import { db, pool, analysisJobsTable, downloadTokensTable } from "@workspace/db";
import { eq, and, or, sql, lt, asc } from "drizzle-orm";

const MAX_WORKERS_PER_SERVICE = 15;
const MAX_TOTAL_WORKERS = 50;
const JOB_TTL_MS = 60 * 60 * 1000;
const DOWNLOAD_TTL_MS = 10 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 2 * 60 * 1000;
const POLL_INTERVAL_MS = 2000;

const jobBlobStore = new Map<string, any>();

export function storeJobBlob(jobId: string, data: any): void {
  jobBlobStore.set(jobId, data);
}

export function retrieveJobBlob(jobId: string): any | undefined {
  const data = jobBlobStore.get(jobId);
  jobBlobStore.delete(jobId);
  return data;
}

type WorkerFn = (
  jobId: string,
  inputMeta: any,
  updateProgress: (progress: number, step: string) => Promise<void>,
) => Promise<any>;

interface ServiceWorkerConfig {
  serviceType: string;
  maxConcurrent: number;
  workerFn: WorkerFn;
}

const registeredServices = new Map<string, ServiceWorkerConfig>();
const activeWorkerCounts = new Map<string, number>();
let pollTimer: ReturnType<typeof setInterval> | null = null;
let cleanupTimer: ReturnType<typeof setInterval> | null = null;

export function registerService(config: ServiceWorkerConfig) {
  const maxC = Math.min(config.maxConcurrent, MAX_WORKERS_PER_SERVICE);
  registeredServices.set(config.serviceType, { ...config, maxConcurrent: maxC });
  if (!activeWorkerCounts.has(config.serviceType)) {
    activeWorkerCounts.set(config.serviceType, 0);
  }
  ensurePolling();
  // Recover any jobs orphaned by a prior crash/restart: nothing is processing them right now
  // (workers don't survive restarts), so mark them errored once on first registration. Without
  // this, the row sits at status=processing forever and the frontend polls indefinitely.
  void recoverOrphanedJobs(config.serviceType);
}

async function recoverOrphanedJobs(serviceType: string) {
  try {
    const orphaned = await db
      .update(analysisJobsTable)
      .set({
        status: "error",
        errorMessage: "Server was restarted while this job was running. Please retry.",
        completedAt: new Date(),
      })
      .where(
        and(
          eq(analysisJobsTable.serviceType, serviceType),
          eq(analysisJobsTable.status, "processing"),
        ),
      )
      .returning({ id: analysisJobsTable.id });
    if (orphaned.length > 0) {
      console.warn(`[JobQueue] Recovered ${orphaned.length} orphaned ${serviceType} job(s) after restart`);
    }
  } catch (err: any) {
    console.error(`[JobQueue] Failed to recover orphaned ${serviceType} jobs:`, err.message);
  }
}

function ensurePolling() {
  if (!pollTimer) {
    pollTimer = setInterval(pollForWork, POLL_INTERVAL_MS);
    cleanupTimer = setInterval(cleanupExpired, CLEANUP_INTERVAL_MS);
    console.log("[JobQueue] Worker pool started — polling for jobs");
  }
}

function getTotalActive(): number {
  let total = 0;
  for (const count of activeWorkerCounts.values()) total += count;
  return total;
}

async function pollForWork() {
  if (getTotalActive() >= MAX_TOTAL_WORKERS) return;

  for (const [serviceType, config] of registeredServices) {
    const currentCount = activeWorkerCounts.get(serviceType) || 0;
    if (currentCount >= config.maxConcurrent) continue;
    if (getTotalActive() >= MAX_TOTAL_WORKERS) break;

    try {
      const result = await db
        .select()
        .from(analysisJobsTable)
        .where(
          and(
            eq(analysisJobsTable.serviceType, serviceType),
            eq(analysisJobsTable.status, "queued"),
          ),
        )
        .orderBy(asc(analysisJobsTable.priority), asc(analysisJobsTable.createdAt))
        .limit(1);

      if (result.length === 0) continue;

      const job = result[0];

      const updateResult = await db
        .update(analysisJobsTable)
        .set({ status: "processing", startedAt: new Date() })
        .where(
          and(
            eq(analysisJobsTable.id, job.id),
            eq(analysisJobsTable.status, "queued"),
          ),
        )
        .returning({ id: analysisJobsTable.id });

      if (updateResult.length === 0) continue;

      activeWorkerCounts.set(serviceType, currentCount + 1);
      runWorker(serviceType, job.id, job.inputMeta, config.workerFn);
    } catch (err) {
      console.error(`[JobQueue] Error polling ${serviceType}:`, err);
    }
  }
}

async function runWorker(serviceType: string, jobId: string, inputMeta: any, workerFn: WorkerFn) {
  try {
    const updateProgress = async (progress: number, step: string) => {
      await db
        .update(analysisJobsTable)
        .set({ progress, currentStep: step })
        .where(eq(analysisJobsTable.id, jobId));
    };

    const resultData = await workerFn(jobId, inputMeta, updateProgress);

    await db
      .update(analysisJobsTable)
      .set({
        status: "complete",
        progress: 100,
        currentStep: "Complete",
        resultData,
        completedAt: new Date(),
      })
      .where(eq(analysisJobsTable.id, jobId));
  } catch (err: any) {
    console.error(`[JobQueue] Worker error ${serviceType}/${jobId}:`, err.message);
    await db
      .update(analysisJobsTable)
      .set({
        status: "error",
        errorMessage: err.message || "Processing failed",
        completedAt: new Date(),
      })
      .where(eq(analysisJobsTable.id, jobId));
  } finally {
    const current = activeWorkerCounts.get(serviceType) || 1;
    activeWorkerCounts.set(serviceType, Math.max(0, current - 1));
  }
}

async function withRetry<T>(fn: () => Promise<T>, retries = 3, delayMs = 500): Promise<T> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      const isTransient = /connection terminated|ECONNRESET|ECONNREFUSED|timeout/i.test(err.message || "")
        || /connection terminated/i.test(err.cause?.message || "");
      if (!isTransient || attempt === retries) throw err;
      console.warn(`[JobQueue] DB retry ${attempt}/${retries}: ${err.message}`);
      await new Promise(r => setTimeout(r, delayMs * attempt));
    }
  }
  throw new Error("Unreachable");
}

export async function enqueueJob(
  serviceType: string,
  inputMeta: any,
  opts?: { userId?: string; priority?: number },
): Promise<{ jobId: string; queuePosition: number }> {
  if (!registeredServices.has(serviceType)) {
    throw new Error(`Service "${serviceType}" is not registered`);
  }

  const jobId = `${serviceType}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  await withRetry(() => db.insert(analysisJobsTable).values({
    id: jobId,
    serviceType,
    status: "queued",
    progress: 0,
    currentStep: "Queued...",
    inputMeta,
    userId: opts?.userId,
    priority: opts?.priority ?? 0,
  }));

  const queueResult = await withRetry(() => db
    .select({ count: sql<number>`count(*)` })
    .from(analysisJobsTable)
    .where(
      and(
        eq(analysisJobsTable.serviceType, serviceType),
        or(
          eq(analysisJobsTable.status, "queued"),
          eq(analysisJobsTable.status, "processing"),
        ),
      ),
    ));

  const queuePosition = Number(queueResult[0]?.count || 1);

  return { jobId, queuePosition };
}

export async function getJobStatus(jobId: string) {
  const results = await db
    .select()
    .from(analysisJobsTable)
    .where(eq(analysisJobsTable.id, jobId))
    .limit(1);

  if (results.length === 0) return null;

  const job = results[0];

  let queuePosition: number | undefined;
  if (job.status === "queued") {
    const posResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(analysisJobsTable)
      .where(
        and(
          eq(analysisJobsTable.serviceType, job.serviceType),
          eq(analysisJobsTable.status, "queued"),
          sql`${analysisJobsTable.createdAt} <= ${job.createdAt}`,
        ),
      );
    queuePosition = Number(posResult[0]?.count || 1);
  }

  return {
    status: job.status,
    progress: job.progress,
    currentStep: job.currentStep,
    resultData: job.status === "complete" ? job.resultData : undefined,
    error: job.errorMessage || undefined,
    queuePosition,
    createdAt: job.createdAt,
    startedAt: job.startedAt,
    completedAt: job.completedAt,
  };
}

export async function storeDownloadToken(
  token: string,
  buf: Buffer,
  contentType: string,
  filename: string,
): Promise<void> {
  await db.insert(downloadTokensTable).values({
    token,
    fileData: buf.toString("base64"),
    contentType,
    filename,
  });
}

export async function consumeDownloadToken(token: string): Promise<{
  buf: Buffer;
  contentType: string;
  filename: string;
} | null> {
  const results = await db
    .select()
    .from(downloadTokensTable)
    .where(eq(downloadTokensTable.token, token))
    .limit(1);

  if (results.length === 0) return null;

  const entry = results[0];
  const age = Date.now() - new Date(entry.createdAt).getTime();
  if (age > DOWNLOAD_TTL_MS) {
    await db.delete(downloadTokensTable).where(eq(downloadTokensTable.token, token));
    return null;
  }

  await db.delete(downloadTokensTable).where(eq(downloadTokensTable.token, token));

  return {
    buf: Buffer.from(entry.fileData, "base64"),
    contentType: entry.contentType,
    filename: entry.filename,
  };
}

async function cleanupExpired() {
  try {
    const jobCutoff = new Date(Date.now() - JOB_TTL_MS);
    await db
      .delete(analysisJobsTable)
      .where(lt(analysisJobsTable.createdAt, jobCutoff));

    const dlCutoff = new Date(Date.now() - DOWNLOAD_TTL_MS);
    await db
      .delete(downloadTokensTable)
      .where(lt(downloadTokensTable.createdAt, dlCutoff));
  } catch (err) {
    console.error("[JobQueue] Cleanup error:", err);
  }
}

export async function getQueueStats() {
  const stats: Record<string, { queued: number; processing: number; completed: number; errored: number }> = {};

  for (const serviceType of registeredServices.keys()) {
    const rows = await db
      .select({
        status: analysisJobsTable.status,
        count: sql<number>`count(*)`,
      })
      .from(analysisJobsTable)
      .where(eq(analysisJobsTable.serviceType, serviceType))
      .groupBy(analysisJobsTable.status);

    const s = { queued: 0, processing: 0, completed: 0, errored: 0 };
    for (const r of rows) {
      if (r.status === "queued") s.queued = Number(r.count);
      else if (r.status === "processing") s.processing = Number(r.count);
      else if (r.status === "complete") s.completed = Number(r.count);
      else if (r.status === "error") s.errored = Number(r.count);
    }
    stats[serviceType] = s;
  }

  return {
    services: stats,
    totalActive: getTotalActive(),
    maxTotal: MAX_TOTAL_WORKERS,
  };
}

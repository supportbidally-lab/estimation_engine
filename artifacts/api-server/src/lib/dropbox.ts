import { db, userDropboxTokensTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { Request } from "express";

const AUTH_URL = "https://www.dropbox.com/oauth2/authorize";
const TOKEN_URL = "https://api.dropboxapi.com/oauth2/token";
const REVOKE_URL = "https://api.dropboxapi.com/2/auth/token/revoke";
const API_BASE = "https://api.dropboxapi.com/2";
const CONTENT_BASE = "https://content.dropboxapi.com/2";

export const DROPBOX_SCOPES = [
  "files.content.read",
  "files.content.write",
  "files.metadata.read",
  "account_info.read",
].join(" ");

export function dropboxConfigured(): boolean {
  return Boolean(process.env.DROPBOX_APP_KEY && process.env.DROPBOX_APP_SECRET);
}

export function getRedirectUri(req: Request): string {
  const proto = (req.headers["x-forwarded-proto"] as string) || "https";
  const host = (req.headers["x-forwarded-host"] as string) || req.headers["host"] || "localhost";
  return `${proto}://${host}/api/dropbox/callback`;
}

export function buildAuthUrl(redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.DROPBOX_APP_KEY!,
    response_type: "code",
    redirect_uri: redirectUri,
    state,
    token_access_type: "offline",
    scope: DROPBOX_SCOPES,
  });
  return `${AUTH_URL}?${params.toString()}`;
}

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  account_id?: string;
};

export async function exchangeCode(code: string, redirectUri: string): Promise<TokenResponse> {
  const body = new URLSearchParams({
    code,
    grant_type: "authorization_code",
    redirect_uri: redirectUri,
    client_id: process.env.DROPBOX_APP_KEY!,
    client_secret: process.env.DROPBOX_APP_SECRET!,
  });
  const r = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!r.ok) throw new Error(`Dropbox token exchange failed: ${r.status} ${await r.text()}`);
  return (await r.json()) as TokenResponse;
}

async function refreshToken(refresh: string): Promise<TokenResponse> {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refresh,
    client_id: process.env.DROPBOX_APP_KEY!,
    client_secret: process.env.DROPBOX_APP_SECRET!,
  });
  const r = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!r.ok) throw new Error(`Dropbox refresh failed: ${r.status} ${await r.text()}`);
  return (await r.json()) as TokenResponse;
}

export async function getCurrentAccount(accessToken: string): Promise<{ account_id: string; email: string; name?: { display_name?: string } }> {
  const r = await fetch(`${API_BASE}/users/get_current_account`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!r.ok) throw new Error(`Dropbox account info failed: ${r.status}`);
  return r.json() as Promise<{ account_id: string; email: string; name?: { display_name?: string } }>;
}

export async function saveTokens(
  userId: string,
  token: TokenResponse,
  fallbackRefresh?: string,
): Promise<void> {
  const account = await getCurrentAccount(token.access_token);
  const expiresAt = token.expires_in ? new Date(Date.now() + token.expires_in * 1000) : null;
  const refresh = token.refresh_token || fallbackRefresh || null;
  await db
    .insert(userDropboxTokensTable)
    .values({
      userId,
      accessToken: token.access_token,
      refreshToken: refresh,
      accountId: account.account_id,
      accountEmail: account.email,
      expiresAt,
      scope: token.scope || DROPBOX_SCOPES,
    })
    .onConflictDoUpdate({
      target: userDropboxTokensTable.userId,
      set: {
        accessToken: token.access_token,
        refreshToken: refresh,
        accountId: account.account_id,
        accountEmail: account.email,
        expiresAt,
        scope: token.scope || DROPBOX_SCOPES,
        updatedAt: new Date(),
      },
    });
}

const refreshLocks = new Map<string, Promise<{ accessToken: string; accountEmail: string | null } | null>>();

async function doRefresh(userId: string): Promise<{ accessToken: string; accountEmail: string | null } | null> {
  const [row] = await db.select().from(userDropboxTokensTable).where(eq(userDropboxTokensTable.userId, userId));
  if (!row) return null;
  const stale = row.expiresAt ? row.expiresAt.getTime() - Date.now() < 60_000 : false;
  if (!stale || !row.refreshToken) {
    return { accessToken: row.accessToken, accountEmail: row.accountEmail };
  }
  const refreshed = await refreshToken(row.refreshToken);
  const expiresAt = refreshed.expires_in ? new Date(Date.now() + refreshed.expires_in * 1000) : null;
  await db
    .update(userDropboxTokensTable)
    .set({
      accessToken: refreshed.access_token,
      refreshToken: refreshed.refresh_token || row.refreshToken,
      expiresAt,
      scope: refreshed.scope || row.scope,
      updatedAt: new Date(),
    })
    .where(eq(userDropboxTokensTable.userId, userId));
  return { accessToken: refreshed.access_token, accountEmail: row.accountEmail };
}

export async function getValidAccessToken(userId: string): Promise<{ accessToken: string; accountEmail: string | null } | null> {
  const existing = refreshLocks.get(userId);
  if (existing) return existing;
  const p = doRefresh(userId).finally(() => { refreshLocks.delete(userId); });
  refreshLocks.set(userId, p);
  return p;
}

export async function getStatus(userId: string): Promise<{ connected: boolean; accountEmail: string | null }> {
  const [row] = await db
    .select({ accountEmail: userDropboxTokensTable.accountEmail })
    .from(userDropboxTokensTable)
    .where(eq(userDropboxTokensTable.userId, userId));
  return { connected: Boolean(row), accountEmail: row?.accountEmail ?? null };
}

export async function disconnect(userId: string): Promise<void> {
  const [row] = await db.select().from(userDropboxTokensTable).where(eq(userDropboxTokensTable.userId, userId));
  if (row?.accessToken) {
    try {
      await fetch(REVOKE_URL, { method: "POST", headers: { Authorization: `Bearer ${row.accessToken}` } });
    } catch {}
  }
  await db.delete(userDropboxTokensTable).where(eq(userDropboxTokensTable.userId, userId));
}

export type DropboxFile = {
  name: string;
  path_lower: string;
  path_display: string;
  ".tag": "file" | "folder";
  size?: number;
  client_modified?: string;
};

export async function listFolder(
  accessToken: string,
  path: string,
  cursor?: string,
): Promise<{ entries: DropboxFile[]; cursor?: string; has_more: boolean }> {
  const url = cursor ? `${API_BASE}/files/list_folder/continue` : `${API_BASE}/files/list_folder`;
  const body = cursor ? { cursor } : { path: path || "", recursive: false, include_non_downloadable_files: false };
  const r = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`Dropbox list failed: ${r.status} ${await r.text()}`);
  return r.json() as Promise<{ entries: DropboxFile[]; cursor?: string; has_more: boolean }>;
}

export class DropboxFileTooLargeError extends Error {
  constructor(public size: number, public limit: number) {
    super(`Dropbox file too large: ${size} > ${limit}`);
  }
}

export async function downloadFile(
  accessToken: string,
  path: string,
  maxBytes?: number,
): Promise<{ buffer: Buffer; name: string }> {
  const r = await fetch(`${CONTENT_BASE}/files/download`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Dropbox-API-Arg": JSON.stringify({ path }),
    },
  });
  if (!r.ok) throw new Error(`Dropbox download failed: ${r.status} ${await r.text()}`);
  const meta = JSON.parse(r.headers.get("dropbox-api-result") || "{}");
  if (maxBytes != null) {
    const metaSize = Number(meta?.size);
    if (Number.isFinite(metaSize) && metaSize > maxBytes) {
      try { r.body?.cancel?.(); } catch {}
      throw new DropboxFileTooLargeError(metaSize, maxBytes);
    }
    const cl = Number(r.headers.get("content-length") || "0");
    if (cl > maxBytes) {
      try { r.body?.cancel?.(); } catch {}
      throw new DropboxFileTooLargeError(cl, maxBytes);
    }
  }
  const ab = await r.arrayBuffer();
  if (maxBytes != null && ab.byteLength > maxBytes) {
    throw new DropboxFileTooLargeError(ab.byteLength, maxBytes);
  }
  return { buffer: Buffer.from(ab), name: meta.name || path.split("/").pop() || "file" };
}

export async function uploadFile(
  accessToken: string,
  path: string,
  data: Buffer,
  mode: "add" | "overwrite" = "overwrite",
): Promise<{ id: string; path_display: string; size: number }> {
  const r = await fetch(`${CONTENT_BASE}/files/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/octet-stream",
      "Dropbox-API-Arg": JSON.stringify({ path, mode, autorename: mode === "add", mute: true, strict_conflict: false }),
    },
    body: data,
  });
  if (!r.ok) throw new Error(`Dropbox upload failed: ${r.status} ${await r.text()}`);
  return r.json() as Promise<{ id: string; path_display: string; size: number }>;
}

import { Router, type IRouter, type Request, type Response } from "express";
import crypto from "crypto";
import {
  dropboxConfigured,
  getRedirectUri,
  buildAuthUrl,
  exchangeCode,
  saveTokens,
  getValidAccessToken,
  getStatus,
  disconnect,
  listFolder,
  downloadFile,
  uploadFile,
  DropboxFileTooLargeError,
  type DropboxFile,
} from "../lib/dropbox";

export const dropboxRouter: IRouter = Router();

const STATE_COOKIE = "dbx_state";
const RETURN_COOKIE = "dbx_return";
const ALLOWED_EXT = /\.(pdf|dwg|dxf|xlsx|xls|csv|png|jpg|jpeg)$/i;
const MAX_IMPORT_BYTES = 50 * 1024 * 1024;
const ALLOWED_EXPORT_PATH = /^\/api\/download\/[A-Za-z0-9_-]+$/;
const MAX_EXPORT_BYTES = 50 * 1024 * 1024;

function isSafeReturnTo(v: unknown): v is string {
  return typeof v === "string" && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\");
}

function requireAuth(req: Request, res: Response): string | null {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  return req.user.id;
}

function requireConfigured(res: Response): boolean {
  if (!dropboxConfigured()) {
    res.status(503).json({ error: "Dropbox is not configured on this server. Ask the operator to set DROPBOX_APP_KEY and DROPBOX_APP_SECRET." });
    return false;
  }
  return true;
}

dropboxRouter.get("/status", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const s = await getStatus(userId);
    res.json({ ...s, configured: dropboxConfigured() });
  } catch (e) {
    req.log.error({ err: e }, "dropbox status failed");
    res.status(500).json({ error: "Failed to read Dropbox status" });
  }
});

dropboxRouter.get("/connect", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  if (!requireConfigured(res)) return;
  const state = crypto.randomBytes(24).toString("hex");
  const returnTo = isSafeReturnTo(req.query.returnTo) ? req.query.returnTo : "/account?tab=settings&dropbox=connected";
  res.cookie(STATE_COOKIE, state, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 10 * 60 * 1000 });
  res.cookie(RETURN_COOKIE, returnTo, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 10 * 60 * 1000 });
  res.redirect(buildAuthUrl(getRedirectUri(req), state));
});

dropboxRouter.get("/callback", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  if (!requireConfigured(res)) return;
  const { code, state, error } = req.query as Record<string, string | undefined>;
  const expected = req.cookies?.[STATE_COOKIE];
  const rawReturn = req.cookies?.[RETURN_COOKIE];
  const returnTo = isSafeReturnTo(rawReturn) ? rawReturn : "/account?tab=settings";
  res.clearCookie(STATE_COOKIE, { path: "/" });
  res.clearCookie(RETURN_COOKIE, { path: "/" });
  if (error) {
    res.redirect(`${returnTo}${returnTo.includes("?") ? "&" : "?"}dropbox=error&reason=${encodeURIComponent(error)}`);
    return;
  }
  if (!code || !state || !expected || state !== expected) {
    res.status(400).send("Invalid Dropbox callback");
    return;
  }
  try {
    const token = await exchangeCode(code, getRedirectUri(req));
    await saveTokens(userId, token);
    res.redirect(returnTo);
  } catch (e) {
    req.log.error({ err: e }, "dropbox callback failed");
    res.redirect(`${returnTo}${returnTo.includes("?") ? "&" : "?"}dropbox=error`);
  }
});

dropboxRouter.post("/disconnect", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    await disconnect(userId);
    res.json({ ok: true });
  } catch (e) {
    req.log.error({ err: e }, "dropbox disconnect failed");
    res.status(500).json({ error: "Failed to disconnect Dropbox" });
  }
});

dropboxRouter.get("/files", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const tok = await getValidAccessToken(userId);
    if (!tok) {
      res.status(409).json({ error: "Dropbox not connected" });
      return;
    }
    const path = typeof req.query.path === "string" ? req.query.path : "";
    const cursor = typeof req.query.cursor === "string" ? req.query.cursor : undefined;
    const page = await listFolder(tok.accessToken, path, cursor);
    const entries = page.entries
      .filter((e: DropboxFile) => e[".tag"] === "folder" || ALLOWED_EXT.test(e.name))
      .map((e: DropboxFile) => ({
        name: e.name,
        path: e.path_display,
        type: e[".tag"],
        size: e.size,
        modified: e.client_modified,
      }));
    res.json({ entries, cursor: page.cursor, hasMore: page.has_more });
  } catch (e) {
    req.log.error({ err: e }, "dropbox list failed");
    res.status(502).json({ error: "Failed to list Dropbox files" });
  }
});

dropboxRouter.post("/import", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const { path } = req.body as { path?: string };
    if (!path || typeof path !== "string") {
      res.status(400).json({ error: "Missing 'path'" });
      return;
    }
    const name = path.split("/").pop() || "";
    if (!ALLOWED_EXT.test(name)) {
      res.status(400).json({ error: "File type not allowed" });
      return;
    }
    const tok = await getValidAccessToken(userId);
    if (!tok) {
      res.status(409).json({ error: "Dropbox not connected" });
      return;
    }
    const file = await downloadFile(tok.accessToken, path, MAX_IMPORT_BYTES);
    res.json({
      ok: true,
      name: file.name,
      size: file.buffer.length,
      base64: file.buffer.toString("base64"),
    });
  } catch (e) {
    if (e instanceof DropboxFileTooLargeError) {
      res.status(413).json({ error: `File too large (max ${MAX_IMPORT_BYTES / 1024 / 1024} MB)` });
      return;
    }
    req.log.error({ err: e }, "dropbox import failed");
    res.status(502).json({ error: "Failed to import file from Dropbox" });
  }
});

dropboxRouter.post("/export", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const { folder, filename, downloadUrl, base64 } = req.body as {
      folder?: string;
      filename?: string;
      downloadUrl?: string;
      base64?: string;
    };
    if (!filename || (!downloadUrl && !base64)) {
      res.status(400).json({ error: "Missing 'filename' and one of 'downloadUrl' or 'base64'" });
      return;
    }
    const tok = await getValidAccessToken(userId);
    if (!tok) {
      res.status(409).json({ error: "Dropbox not connected" });
      return;
    }
    let buf: Buffer;
    if (base64) {
      buf = Buffer.from(base64, "base64");
      if (buf.length > MAX_EXPORT_BYTES) {
        res.status(413).json({ error: "File too large to export to Dropbox" });
        return;
      }
    } else {
      if (typeof downloadUrl !== "string" || !ALLOWED_EXPORT_PATH.test(downloadUrl)) {
        res.status(400).json({ error: "downloadUrl must be a relative /api/download/<token> path" });
        return;
      }
      const port = process.env.PORT || "8080";
      const r = await fetch(`http://127.0.0.1:${port}${downloadUrl}`);
      if (!r.ok) {
        res.status(502).json({ error: `Could not fetch source file (${r.status})` });
        return;
      }
      const len = Number(r.headers.get("content-length") || "0");
      if (len > MAX_EXPORT_BYTES) {
        res.status(413).json({ error: "File too large to export to Dropbox" });
        return;
      }
      const ab = await r.arrayBuffer();
      if (ab.byteLength > MAX_EXPORT_BYTES) {
        res.status(413).json({ error: "File too large to export to Dropbox" });
        return;
      }
      buf = Buffer.from(ab);
    }
    const safeFolder = (folder || "Bidally").replace(/[^a-zA-Z0-9 _\-/]/g, "_").replace(/\/+$/g, "");
    const safeName = filename.replace(/[^a-zA-Z0-9._\- ]/g, "_");
    const target = `/${safeFolder.startsWith("/") ? safeFolder.slice(1) : safeFolder}/${safeName}`;
    const result = await uploadFile(tok.accessToken, target, buf, "overwrite");
    res.json({ ok: true, path: result.path_display, size: result.size });
  } catch (e) {
    req.log.error({ err: e }, "dropbox export failed");
    res.status(502).json({ error: "Failed to export file to Dropbox" });
  }
});

export default dropboxRouter;

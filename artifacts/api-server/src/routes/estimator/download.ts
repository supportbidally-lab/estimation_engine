import { Router, type IRouter } from "express";
import { getFile } from "../../lib/file-store";

const router: IRouter = Router();

router.get("/download/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const file = getFile(raw);
  if (!file) {
    res.status(404).json({ error: "File not found or expired" });
    return;
  }
  res.setHeader("Content-Type", file.mimeType);
  res.setHeader("Content-Disposition", `attachment; filename="${file.fileName}"`);
  res.setHeader("Content-Length", file.data.length);
  res.send(file.data);
});

export default router;

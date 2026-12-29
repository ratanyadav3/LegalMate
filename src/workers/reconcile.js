import { stat } from "node:fs/promises";
import { DocumentVersion } from "../modules/documents/document.model.js";
import { enqueue } from "../queues/document.queue.js";
import { filePathFor } from "../services/storage.js";

const minutesAgo = (n) => new Date(Date.now() - n * 60_000);

export async function reconcile() {
  const uploads = await DocumentVersion.find({
    processingStatus: "uploading",
    updatedAt: { $lt: minutesAgo(10) },
  });
  for (const version of uploads) {
    const info = await stat(filePathFor(version.storageKey)).catch(() => null);
    const complete = info?.size === version.fileSize;
    version.processingStatus = complete ? "pending" : "failed";
    if (!complete) {
      version.failure = {
        code: "UPLOAD_INCOMPLETE",
        message: "Please upload the file again",
        failedAt: new Date(),
      };
    }
    await version.save();
  }

  const stuck = await DocumentVersion.find({
    stage: "extract",
    $or: [
      { processingStatus: "pending" },
      { processingStatus: "processing", updatedAt: { $lt: minutesAgo(10) } },
    ],
  }).select("_id");
  for (const version of stuck) await enqueue(version.id);
}

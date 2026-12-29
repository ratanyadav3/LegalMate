import { UnrecoverableError } from "bullmq";
import {
  Document,
  DocumentVersion,
} from "../modules/documents/document.model.js";
import { extractPages } from "../modules/extraction/extract.js";
import { Page } from "../modules/extraction/page.model.js";
import { filePathFor } from "../services/storage.js";

export async function processVersion(job) {
  const { versionId } = job.data;
  const version = await DocumentVersion.findOneAndUpdate(
    {
      _id: versionId,
      stage: "extract",
      processingStatus: { $in: ["pending", "processing"] },
    },
    { $set: { processingStatus: "processing" }, $unset: { failure: 1 } },
    { returnDocument: "after" },
  );
  if (!version) return; // deleted or already done

  try {
    const texts = await extractPages(
      filePathFor(version.storageKey),
      version.mimeType,
    );
    if (!texts.some((text) => text.trim())) {
      throw new UnrecoverableError("NO_TEXT");
    }

    const { ownerId, documentId } = version;
    await Page.deleteMany({ versionId }); // safe to run twice
    await Page.insertMany(
      texts.map((text, i) => ({
        ownerId,
        documentId,
        versionId,
        pageNo: i + 1,
        text,
      })),
    );

    // The user may have deleted the document while we worked
    if (!(await Document.exists({ _id: documentId, deletedAt: null }))) {
      await Page.deleteMany({ versionId });
      return;
    }

    version.stage = "analyse";
    version.processingStatus = "pending"; // waits for Phase 3
    await version.save();
  } catch (error) {
    const final =
      error instanceof UnrecoverableError ||
      job.attemptsMade + 1 >= job.opts.attempts;
    if (final) {
      await DocumentVersion.updateOne(
        { _id: versionId },
        {
          processingStatus: "failed",
          failure: {
            code: "EXTRACTION_FAILED",
            message: "We could not read text from this file",
            details: error.name + ": " + error.message,
            failedAt: new Date(),
          },
        },
      );
    }
    throw error;
  }
}

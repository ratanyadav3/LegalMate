import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { fileTypeFromFile } from "file-type";
import mongoose from "mongoose";
import { Document, DocumentVersion } from "./document.model.js";
import { saveFile, removeFile } from "../../services/storage.js";
import AppError from "../../utils/AppError.js";
import { enqueue } from "../../queues/document.queue.js";
import { Page } from "../extraction/page.model.js";

async function hashFile(filePath) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(filePath)) hash.update(chunk);
  return hash.digest("hex");
}

export async function upload(ownerId, file, title) {
  const type = await fileTypeFromFile(file.path);
  if (!["pdf", "docx"].includes(type?.ext)) {
    throw new AppError(415, "UNSUPPORTED_FILE_TYPE", "Use a PDF or DOCX file");
  }

  const fileHash = await hashFile(file.path);
  const document = await Document.create({
    ownerId,
    title: title ?? file.originalname,
  });
  const versionId = new mongoose.Types.ObjectId();
  const version = await DocumentVersion.create({
    _id: versionId,
    documentId: document._id,
    ownerId,
    versionNo: 1,
    fileName: file.originalname,
    storageKey: `users/${ownerId}/${versionId}`,
    mimeType: type.mime,
    fileSize: file.size,
    fileHash,
  });

  await saveFile(file.path, version.storageKey);
  version.processingStatus = "pending";
  await version.save();
  // If this fails, the reconciler retries later
  await enqueue(version.id).catch((error) => console.error(error.message));

  return { documentId: document.id, versionId: version.id, status: "pending" };
}

export async function getOne(ownerId, id) {
  const document =
    mongoose.isValidObjectId(id) &&
    (await Document.findOne({ _id: id, ownerId, deletedAt: null }).lean());
  if (!document) {
    throw new AppError(404, "NOT_FOUND", "Document not found");
  }

  const versions = await DocumentVersion.find({ documentId: id, ownerId })
    .select(
      "versionNo fileName fileSize processingStatus stage " +
        "failure.code failure.message createdAt",
    )
    .sort({ versionNo: 1 })
    .lean();
  return { ...document, versions };
}

export async function list(ownerId, { cursor, limit }) {
  const filter = { ownerId, deletedAt: null };
  if (cursor) filter._id = { $lt: cursor };

  // Fetch one extra to learn whether another page exists
  const rows = await Document.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .select("title lastVersionNo createdAt")
    .lean();
  const items = rows.slice(0, limit);

  return {
    items,
    nextCursor: rows.length > limit ? items.at(-1)._id : null,
  };
}

async function purge(documentId) {
  const versions = await DocumentVersion.find({ documentId })
    .select("storageKey")
    .lean();
  for (const { storageKey } of versions) await removeFile(storageKey);

  await Page.deleteMany({ documentId });
  await DocumentVersion.deleteMany({ documentId });
  await Document.deleteOne({ _id: documentId });
}

export async function remove(ownerId, id) {
  const document =
    mongoose.isValidObjectId(id) &&
    (await Document.findOneAndUpdate(
      { _id: id, ownerId, deletedAt: null },
      { deletedAt: new Date() },
    ));
  if (!document) {
    throw new AppError(404, "NOT_FOUND", "Document not found");
  }
  // Not awaited: the response doesn't wait for cleanup
  purge(document._id).catch((error) => console.error(error.message));
}

export async function purgeDeleted() {
  const documents = await Document.find({ deletedAt: { $ne: null } })
    .select("_id")
    .lean();
  for (const { _id } of documents) {
    await purge(_id).catch((error) => console.error(error.message));
  }
}

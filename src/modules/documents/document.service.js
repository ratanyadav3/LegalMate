import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { fileTypeFromFile } from "file-type";
import mongoose from "mongoose";
import { Document, DocumentVersion } from "./document.model.js";
import { saveFile } from "../../services/storage.js";
import AppError from "../../utils/AppError.js";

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
    .select("versionNo fileName fileSize processingStatus createdAt")
    .sort({ versionNo: 1 })
    .lean();
  return { ...document, versions };
}

import mongoose from "mongoose";

const { Schema } = mongoose;
const ref = (model) => ({
  type: Schema.Types.ObjectId,
  ref: model,
  required: true,
});

const documentSchema = new Schema(
  {
    ownerId: ref("User"),
    title: { type: String, required: true, trim: true },
    lastVersionNo: { type: Number, default: 1 },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
documentSchema.index({ ownerId: 1, createdAt: -1 });

const versionSchema = new Schema(
  {
    documentId: ref("Document"),
    ownerId: ref("User"),
    versionNo: { type: Number, required: true, min: 1 },
    fileName: { type: String, required: true },
    storageKey: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true, min: 1 },
    fileHash: { type: String, required: true },
    processingStatus: {
      type: String,
      enum: ["uploading", "pending", "processing", "completed", "failed"],
      default: "uploading",
    },
    stage: {
      type: String,
      enum: ["extract", "analyse", "embed"],
      default: "extract",
    },
    failure: { code: String, message: String, details: String, failedAt: Date },
  },
  { timestamps: true },
);
versionSchema.index({ documentId: 1, versionNo: 1 }, { unique: true });
versionSchema.index({ ownerId: 1, fileHash: 1 });

export const Document = mongoose.model("Document", documentSchema);
export const DocumentVersion = mongoose.model("DocumentVersion", versionSchema);

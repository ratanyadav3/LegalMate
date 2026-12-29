import mongoose from "mongoose";

const { Schema } = mongoose;
const id = { type: Schema.Types.ObjectId, required: true };

const schema = new Schema({
  ownerId: id,
  documentId: id,
  versionId: id,
  pageNo: { type: Number, required: true },
  text: { type: String, default: "" },
});
schema.index({ versionId: 1, pageNo: 1 }, { unique: true });

export const Page = mongoose.model("Page", schema);

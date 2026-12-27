import mongoose from "mongoose";

const schema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  familyId: {
    type: String,
    required: true,
    index: true,
  },

  tokenHash: {
    type: String,
    required: true,
    unique: true,
  },

  expiresAt: {
    type: Date,
    required: true,
    expires: 0,
  },

  usedAt: {
    type: Date,
    default: null,
  },

  revokedAt: {
    type: Date,
    default: null,
  },
});

export const Session = mongoose.model("Session", schema);

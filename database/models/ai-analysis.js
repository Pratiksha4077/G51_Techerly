const { Schema, model, SchemaTypes } = require("mongoose");

const AIAnalysisSchema = new Schema(
  {
    lesson: {
      type: SchemaTypes.ObjectId,
      ref: "lesson",
      required: true,
    },
    videoId: {
      type: String,
      required: true,
    },
    startSec: {
      type: Number,
      required: true,
    },
    endSec: {
      type: Number,
      required: true,
    },
    sourceHash: {
      type: String,
      required: true,
    },
    provider: {
      type: String,
      required: true,
    },
    result: {
      type: SchemaTypes.Mixed,
      required: true,
    },
  },
  { timestamps: true }
);

AIAnalysisSchema.index(
  { lesson: 1, videoId: 1, startSec: 1, endSec: 1 },
  { unique: true }
);

module.exports = model("aiAnalysis", AIAnalysisSchema, "ai_analyses");
import mongoose from "mongoose";
import { record, date } from "./health.js";
export default mongoose.model(
  "WeightLog",
  record(
    {
      weightKg: {
        type: Number,
        required: true,
        min: 0.01,
        validate: Number.isFinite,
      },
      recordedDate: date,
      notes: String,
    },
    "recordedDate",
  ),
);

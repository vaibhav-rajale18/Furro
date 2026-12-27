import mongoose from "mongoose";
import { record, text, date, optionalDate } from "./health.js";
export default mongoose.model(
  "Medication",
  record(
    {
      name: text,
      dosage: text,
      frequency: text,
      startDate: date,
      endDate: optionalDate,
      prescribedBy: String,
      instructions: String,
      isActive: { type: Boolean, required: true, default: true },
    },
    "isActive",
  ),
);

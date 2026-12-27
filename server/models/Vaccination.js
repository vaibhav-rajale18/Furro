import mongoose from "mongoose";
import { record, text, date, optionalDate } from "./health.js";
export default mongoose.model(
  "Vaccination",
  record(
    {
      name: text,
      administeredDate: date,
      nextDueDate: optionalDate,
      vetName: String,
      clinic: String,
      batchNumber: String,
      notes: String,
    },
    "nextDueDate",
  ),
);

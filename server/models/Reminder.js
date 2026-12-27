import mongoose from "mongoose";
import { scheduled, validDate } from "./scheduled.js";
export default mongoose.model(
  "Reminder",
  scheduled({
    title: { type: String, trim: true, required: true },
    category: {
      type: String,
      required: true,
      enum: ["Feeding", "Walk", "Medication", "Grooming", "Vet", "Other"],
      default: "Other",
    },
    repeat: {
      type: String,
      required: true,
      enum: ["ONCE", "DAILY", "WEEKLY"],
      default: "DAILY",
    },
    dueDate: {
      type: String,
      required() {
        return this.repeat !== "DAILY";
      },
      validate: (d) => d == null || validDate(d),
    },
  }),
);

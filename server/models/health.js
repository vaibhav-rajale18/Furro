import mongoose from "mongoose";
import { validDate } from "./scheduled.js";
export const text = { type: String, trim: true, required: true };
export const date = { type: String, required: true, validate: validDate };
export const optionalDate = {
  type: String,
  validate: (d) => d == null || validDate(d),
};
export function record(fields, sort) {
  const ref = (ref) => ({
    type: mongoose.Schema.Types.ObjectId,
    ref,
    index: true,
    required: true,
  });
  const schema = new mongoose.Schema(
    { ownerId: ref("User"), petId: ref("Pet"), ...fields },
    { timestamps: true },
  );
  schema.index({ ownerId: 1, petId: 1, [sort]: 1 });
  return schema;
}

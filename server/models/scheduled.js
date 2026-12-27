import mongoose from "mongoose";
export function validDate(d) {
  return (
    typeof d === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().slice(0, 10) === d
  );
}
export function scheduled(fields) {
  const ref = (ref) => ({
    type: mongoose.Schema.Types.ObjectId,
    ref,
    required: true,
    index: true,
  });
  const schema = new mongoose.Schema(
    {
      ownerId: ref("User"),
      petId: ref("Pet"),
      timeOfDay: {
        type: String,
        required: true,
        match: /^([01]\d|2[0-3]):[0-5]\d$/,
      },
      notes: String,
      isActive: { type: Boolean, default: true, required: true },
      completedDates: [{ type: String, validate: validDate }],
      ...fields,
    },
    { timestamps: true },
  );
  schema.index({ ownerId: 1, petId: 1, isActive: 1 });
  return schema;
}

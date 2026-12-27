import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: { type: String, trim: true, required: true, maxLength: 80 },
    species: {
      type: String,
      required: true,
      enum: ["Dog", "Cat", "Bird", "Rabbit", "Fish", "Other"],
    },
    breed: String,
    gender: {
      type: String,
      enum: ["Male", "Female", "Unknown"],
      default: "Unknown",
    },
    dateOfBirth: { type: Date, validate: (d) => !d || d <= new Date() },
    weightKg: { type: Number, min: 0 },
    photo: String,
    color: String,
    microchipId: String,
    allergies: [String],
    dietNotes: String,
    groomingStyle: String,
    bio: String,
  },
  { timestamps: true, optimisticConcurrency: true },
);
schema.index({ ownerId: 1, createdAt: -1 });
export default mongoose.model("Pet", schema);

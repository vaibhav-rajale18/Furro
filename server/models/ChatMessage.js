import mongoose from "mongoose";
const ref = (ref) => ({
  type: mongoose.Schema.Types.ObjectId,
  ref,
  index: true,
  required: true,
});
const schema = new mongoose.Schema(
  {
    ownerId: ref("User"),
    petId: ref("Pet"),
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, trim: true, required: true, maxLength: 4000 },
    category: {
      type: String,
      enum: ["safety", "diet", "health", "grooming", "general"],
      default: "general",
    },
    usedFallback: { type: Boolean, default: false },
  },
  { timestamps: true },
);
schema.index({ ownerId: 1, petId: 1, createdAt: 1 });
export default mongoose.model("ChatMessage", schema);

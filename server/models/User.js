import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxLength: 80 },
    email: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      lowercase: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: { type: String, required: true, select: false },
    avatar: String,
    refreshTokens: { type: [String], select: false },
  },
  { timestamps: true },
);
schema.set("toJSON", {
  transform(_doc, value) {
    delete value.passwordHash;
    delete value.refreshTokens;
    return value;
  },
});
export default mongoose.model("User", schema);

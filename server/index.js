import { connect } from "./config/db.js";
import app from "./app.js";
if (
  !process.env.MONGO_URI ||
  process.env.JWT_SECRET?.trim() === "replace-with-a-strong-random-secret" ||
  !process.env.CLIENT_ORIGIN ||
  !(process.env.JWT_SECRET?.trim().length >= 32)
)
  throw Error("Set MONGO_URI, CLIENT_ORIGIN and a strong JWT_SECRET in .env");
try {
  await connect();
} catch {
  console.error(
    "MongoDB connection failed. Check MONGO_URI and database access.",
  );
  process.exit(1);
}
app.listen(process.env.PORT || 4000, () =>
  console.info(
    "MongoDB connected. PlawPlus listening on",
    process.env.PORT || 4000,
  ),
);

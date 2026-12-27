import "dotenv/config";
import helmet from "helmet";
import { apiHeaders, apiLimit } from "./middleware/security.js";
import assistant from "./routes/assistant.js";
import health from "./routes/health.js";
import schedule from "./routes/schedule.js";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import cookies from "cookie-parser";
import pets from "./routes/pets.js";
import auth from "./routes/auth.js";
import { folder } from "./utils/photos.js";
import { errors, fail } from "./middleware/errors.js";
const app = express();
const hops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (!Number.isSafeInteger(hops) || hops < 0)
  throw Error("Invalid TRUST_PROXY_HOPS");
app.set("trust proxy", hops);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: process.env.CLIENT_ORIGIN, credentials: true }));
app.use(
  "/uploads",
  express.static(folder, {
    index: false,
    setHeaders: (res) => res.set("X-Content-Type-Options", "nosniff"),
  }),
);
app.use(
  "/api",
  apiHeaders,
  apiLimit,
  express.json({ limit: "1mb" }),
  cookies(),
);
app.get("/api/health", (req, res) =>
  res.json({
    status: "ok",
    db: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  }),
);
app.use("/api/auth", auth);
app.use("/api/pets", pets);
app.use("/api/assistant", assistant);
app.use("/api", schedule);
app.use("/api", health);
app.use(() => fail(404, "Not found"));
app.use(errors);
export default app;

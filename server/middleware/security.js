import { rateLimit } from "express-rate-limit";
import { fail } from "./errors.js";

function limit(requests, keyGenerator) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: requests,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    ...(keyGenerator ? { keyGenerator } : {}),
    message: {
      message: "Too many requests. Please try again later.",
      errors: [],
    },
  });
}
export const apiLimit = limit(600);
export const authLimit = limit(15);
export const chatLimit = limit(20, (req) => req.user.id);
export function apiHeaders(req, res, next) {
  res.set("Cache-Control", "no-store");
  const origin = req.get("Origin");
  if (origin && origin !== process.env.CLIENT_ORIGIN)
    fail(403, "Origin not allowed");
  next();
}

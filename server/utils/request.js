import mongoose from "mongoose";
import Pet from "../models/Pet.js";
import { fail } from "../middleware/errors.js";
export function id(value) {
  if (typeof value !== "string" || !mongoose.isObjectIdOrHexString(value))
    fail(404, "Record not found");
  return value;
}
export async function scope(req) {
  const filter = { ownerId: req.user._id };
  if (req.query.petId !== undefined) {
    filter.petId = id(req.query.petId);
    if (!(await Pet.exists({ _id: filter.petId, ownerId: filter.ownerId })))
      fail(404, "Pet not found");
  }
  return filter;
}
export function localClock(timeZone) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts();
    const { year, month, day, hour, minute } = Object.fromEntries(
      parts.map((p) => [p.type, p.value]),
    );
    return { day: [year, month, day].join("-"), time: hour + ":" + minute };
  } catch {
    fail(400, "Invalid time zone");
  }
}

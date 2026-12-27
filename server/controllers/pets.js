import ChatMessage from "../models/ChatMessage.js";
import { resources } from "./health.js";
import Meal from "../models/MealSchedule.js";
import Reminder from "../models/Reminder.js";
import Pet from "../models/Pet.js";
import { fail } from "../middleware/errors.js";
import { savePhoto, remove } from "../utils/photos.js";
export async function owned(req, res, next) {
  const id = req.params.id;
  if (!/^[a-f\d]{24}$/i.test(id)) fail(404, "Pet not found");
  req.pet = await Pet.findOne({ _id: id, ownerId: req.user._id });
  if (!req.pet) fail(404, "Pet not found");
  next();
}
export const list = async (req, res) =>
  res.json(await Pet.find({ ownerId: req.user._id }).sort({ createdAt: -1 }));
export async function save(req, res) {
  const pet = req.pet || new Pet({ ownerId: req.user._id });
  const body = req.body || {};
  for (const key of [
    "name",
    "species",
    "breed",
    "gender",
    "dateOfBirth",
    "weightKg",
    "color",
    "microchipId",
    "bio",
    "dietNotes",
    "groomingStyle",
  ]) {
    if (Object.hasOwn(body, key))
      pet[key] = body[key] === "" ? undefined : body[key];
  }
  if (body.allergies !== undefined) {
    let tags = body.allergies;
    if (typeof tags === "string") {
      try {
        tags = JSON.parse(tags);
      } catch {
        fail(400, "Invalid allergy list");
      }
    }
    if (!Array.isArray(tags) || tags.some((t) => typeof t !== "string"))
      fail(400, "Invalid allergy list");
    pet.allergies = tags;
  }
  await pet.validate();
  const old = pet.photo;
  if (req.file) pet.photo = await savePhoto(req.file);
  try {
    await pet.save();
  } catch (err) {
    if (req.file) await remove(pet.photo);
    throw err;
  }
  if (req.file) await remove(old);
  res.status(req.pet ? 200 : 201).json(pet);
}
export async function destroy(req, res) {
  const pet = await Pet.findOneAndDelete({
    _id: req.pet.id,
    ownerId: req.user.id,
  });
  const filter = { ownerId: req.user.id, petId: req.pet.id };
  await Promise.all(
    [ChatMessage, Meal, Reminder, ...Object.values(resources)].map((Model) =>
      Model.deleteMany(filter),
    ),
  );
  await remove(pet?.photo);
  res.sendStatus(204);
}

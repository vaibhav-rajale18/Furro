import ChatMessage from "../models/ChatMessage.js";
import Pet from "../models/Pet.js";
import { id } from "../utils/request.js";
import { fail } from "../middleware/errors.js";
import { buildPetContext } from "../utils/petContextBuilder.js";
import { answer, categoryFor } from "../utils/assistant.js";

async function owned(req) {
  const ownerId = req.user._id;
  const petId = id(req.method === "POST" ? req.body?.petId : req.query.petId);
  if (!(await Pet.exists({ ownerId, _id: petId }))) fail(404, "Pet not found");
  return { ownerId, petId };
}
export async function history(req, res) {
  const filter = await owned(req);
  const [messages, context] = await Promise.all([
    ChatMessage.find(filter).sort({ createdAt: 1, _id: 1 }).lean(),
    buildPetContext(filter.ownerId, filter.petId, req.query.timeZone),
  ]);
  res.json({ messages, petContextSummary: context.summary });
}
export async function chat(req, res) {
  const filter = await owned(req);
  const message = req.body.message;
  if (typeof message !== "string" || !message.trim() || message.length > 1000)
    fail(400, "Enter a message of 1 to 1000 characters.");
  const category = categoryFor(message);
  const context = await buildPetContext(
    filter.ownerId,
    filter.petId,
    req.query.timeZone,
  );
  const user = await ChatMessage.create({
    ...filter,
    role: "user",
    content: message,
    category,
  });
  const recent = await ChatMessage.find(
    { ...filter, _id: { $lte: user._id } },
    "-_id role content",
  )
    .sort({ createdAt: -1, _id: -1 })
    .limit(8)
    .lean();
  const reply = await answer(context, recent.reverse(), category);
  if (!(await ChatMessage.exists({ ...filter, _id: user._id })))
    fail(409, "Conversation cleared");
  const assistant = await ChatMessage.create({
    ...filter,
    role: "assistant",
    category,
    ...reply,
  });
  const aiMode = reply.usedFallback ? "fallback" : "live";
  res.json({
    message: assistant,
    aiMode,
    petContextSummary: { ...context.summary, aiMode },
  });
}
export async function clear(req, res) {
  await ChatMessage.deleteMany(await owned(req));
  res.sendStatus(204);
}

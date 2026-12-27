import { createServer } from "node:http";
import ChatMessage from "./models/ChatMessage.js";
import { buildPetContext } from "./utils/petContextBuilder.js";
import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import app from "./app.js";
test("assistant context, history, isolation and provider modes", async (t) => {
  const dbName = "plawplus_test_" + randomUUID().replaceAll("-", "");
  await mongoose.connect(process.env.MONGO_URI, { dbName });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(async () => {
    server.close();
    if (mongoose.connection.name === dbName)
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  async function request(path, method = "GET", body, token, status = 200) {
    const r = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/" + path,
      {
        method,
        headers: {
          "content-type": "application/json",
          authorization: "Bearer " + token,
        },
        body: JSON.stringify(body),
      },
    );
    const data = await r.json().catch(() => null);
    assert.equal(
      r.status,
      status,
      method + " " + path + " " + JSON.stringify(data),
    );
    return data;
  }
  const account = async (name) =>
    (
      await request(
        "auth/register",
        "POST",
        { name, email: name + "@example.test", password: randomUUID() },
        null,
        201,
      )
    ).accessToken;
  const owner = await account("owner"),
    other = await account("other");
  process.env.AI_API_KEY = "";
  const create = (path, body) => request(path, "POST", body, owner, 201);
  const { _id: petId } = await create("pets", {
    name: "Pip",
    species: "Dog",
    breed: "Collie",
    weightKg: 18,
    dateOfBirth: "2022-03-01",
    allergies: ["Chicken"],
    dietNotes: "Salmon",
    bio: "Likes beach walks",
    groomingStyle: "Weekly brushing",
  });
  const { _id: second } = await create("pets", { name: "Leo", species: "Cat" });
  await create("meals", {
    petId,
    mealName: "Breakfast",
    portion: "120g",
    timeOfDay: "07:45",
  });
  await create("medications", {
    petId,
    name: "Course A",
    dosage: "1 tablet",
    frequency: "Daily",
    instructions: "With food",
    startDate: "2024-01-01",
  });
  await create("medications", {
    petId,
    name: "Old course",
    dosage: "1",
    frequency: "Daily",
    isActive: false,
    startDate: "2024-01-01",
  });
  await create("vaccinations", {
    petId,
    name: "Rabies",
    administeredDate: "2020-01-01",
    nextDueDate: "2021-01-01",
  });
  const ownerId = (await request("auth/me", "GET", undefined, owner))._id;
  const { text, summary } = await buildPetContext(ownerId, petId);
  for (const value of [
    "Pip",
    "Collie",
    "years",
    "Chicken",
    "Salmon",
    "Weekly brushing",
    "beach walks",
    "Breakfast",
    "120g",
    "07:45",
    "Course A",
    "With food",
    "Rabies",
    "OVERDUE",
  ])
    assert.ok(text.includes(value), value);
  assert.ok(!text.includes("Old course"));
  assert.equal(summary.activeMedsCount, 1);
  assert.equal(summary.dailyMealsCount, 1);
  assert.equal(summary.overdueVaccinesCount, 1);
  const url = (id) => "assistant/history?petId=" + id;
  const history = (id) => request(url(id), "GET", undefined, owner);
  const send = (id, message) =>
    request("assistant/chat", "POST", { petId: id, message }, owner);
  for (const message of ["  ", "a".repeat(1001)])
    await request("assistant/chat", "POST", { petId, message }, owner, 400);
  await request(url(petId), "GET", undefined, null, 401);
  for (const method of ["GET", "DELETE"])
    await request(url(petId), method, undefined, other, 404);
  await request("assistant/chat", "POST", { petId, message: "Hi" }, other, 404);
  const reply = await send(petId, "Review my meals");
  assert.equal(reply.aiMode, "fallback");
  assert.equal(reply.message.usedFallback, true);
  assert.match(reply.message.content, /Chicken/);
  assert.match(reply.message.content, /AI_API_KEY/);
  process.env.AI_API_KEY = "your-api-key-here";
  assert.equal((await history(petId)).petContextSummary.aiMode, "fallback");
  assert.deepEqual(
    (await history(petId)).messages.map((m) => m.role),
    ["user", "assistant"],
  );
  assert.equal((await send(second, "Separate history")).aiMode, "fallback");
  await request(url(petId), "DELETE", undefined, owner, 204);
  assert.equal((await history(petId)).messages.length, 0);
  assert.equal((await history(second)).messages.length, 2);
  for (let i = 0; i < 4; i++) await send(petId, "question " + i);
  let payload,
    fail = false;
  const mock = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    payload = JSON.parse(body);
    res.statusCode = fail ? 503 : 200;
    res.end(
      JSON.stringify({ choices: [{ message: { content: "Mock response" } }] }),
    );
  });
  mock.listen(0, "127.0.0.1");
  await new Promise((resolve) => mock.once("listening", resolve));
  t.after(() => mock.close());
  process.env.AI_API_URL =
    "http://127.0.0.1:" + mock.address().port + "/chat/completions";
  process.env.AI_API_KEY = "test-only";
  process.env.AI_MODEL = "mock-model";
  const live = await send(petId, "test memory");
  assert.equal(live.aiMode, "live");
  assert.equal(live.message.content, "Mock response");
  assert.equal(payload.model, "mock-model");
  assert.equal(payload.messages.length, 9);
  assert.equal(payload.messages[0].role, "system");
  assert.match(payload.messages[0].content, /Chicken/);
  assert.equal(payload.messages.at(-1).content, "test memory");
  assert.ok(!JSON.stringify(payload).includes("Separate history"));
  fail = true;
  assert.equal((await send(petId, "Checkup")).message.usedFallback, true);
  await request("pets/" + petId, "DELETE", undefined, owner, 204);
  assert.equal(await ChatMessage.countDocuments({ petId }), 0);
  assert.equal(await ChatMessage.countDocuments({ petId: second }), 2);
});

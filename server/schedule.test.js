import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import app from "./app.js";
test("schedule ownership, recurrence and daily completion", async (t) => {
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
  const date = "2025-01-06";
  const timeline = (day = date) =>
    request("schedule/today?date=" + day, "GET", undefined, owner);
  await request("schedule/today", "GET", undefined, null, 401);
  for (const [name, species] of [
    ["Maple", "Dog"],
    ["Milo", "Cat"],
  ]) {
    const { _id: petId } = await request(
      "pets",
      "POST",
      { name, species },
      owner,
      201,
    );
    for (const path of ["meals", "reminders"]) {
      const meal = path === "meals";
      const body = {
        petId,
        timeOfDay: "09:00",
        ...(meal
          ? { mealName: "Breakfast", portion: "85 g", daysOfWeek: [1] }
          : {
              title: "Walk",
              category: "Walk",
              repeat: "WEEKLY",
              dueDate: date,
            }),
      };
      await request(path, "POST", body, other, 404);
      await request(path, "POST", { ...body, timeOfDay: "25:00" }, owner, 400);
      const created = await request(path, "POST", body, owner, 201);
      const url = path + "/" + created._id;
      const [listed] = await request(
        path + "?petId=" + petId + (meal ? "" : "&category=Walk"),
        "GET",
        undefined,
        owner,
      );
      assert.equal(listed.petId.name, name);
      await request(path + "?petId=" + petId, "GET", undefined, other, 404);
      await request(url, "PATCH", { isActive: false }, other, 404);
      await request(url + "/toggle", "PATCH", { date }, other, 404);
      await request(url, "DELETE", undefined, other, 404);
      await request(url, "PATCH", { timeOfDay: "08:15" }, owner);
      assert.equal((await timeline()).items[0].timeOfDay, "08:15");
      assert.equal((await timeline("2025-01-07")).summary.total, 0);
      assert.equal((await timeline("2025-01-13")).summary.total, 1);
      if (!meal) {
        await request(url, "PATCH", { repeat: "ONCE" }, owner);
        assert.equal((await timeline("2025-01-13")).summary.total, 0);
      }
      const toggle = () => request(url + "/toggle", "PATCH", { date }, owner);
      await toggle();
      assert.deepEqual((await timeline()).summary, {
        total: 1,
        completed: 1,
        pending: 0,
        overdue: 0,
      });
      await Promise.all([toggle(), toggle()]);
      assert.equal((await timeline()).summary.completed, 1);
      await toggle();
      assert.equal((await timeline()).summary.overdue, 1);
      await request(url, "DELETE", undefined, owner, 204);
      assert.equal((await timeline()).summary.total, 0);
    }
  }
});

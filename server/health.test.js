import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import app from "./app.js";
test("health records, access control, weight sync and cleanup", async (t) => {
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
  const pet = async (token) =>
    (
      await request(
        "pets",
        "POST",
        { name: "Maple", species: "Dog" },
        token,
        201,
      )
    )._id;
  const petId = await pet(owner),
    foreign = await pet(other);
  const day = (n) =>
    new Date(Date.now() + 86400000 * n).toISOString().slice(0, 10);
  const get = (path) =>
    request(
      path + "?petId=" + petId + "&timeZone=UTC",
      "GET",
      undefined,
      owner,
    );
  const add = (path, fields) =>
    request(path, "POST", { petId, ...fields }, owner, 201);
  const remove = (path) => request(path, "DELETE", undefined, owner, 204);
  const weight = async (expected) =>
    assert.equal(
      (await request("pets/" + petId, "GET", undefined, owner)).weightKg,
      expected,
    );
  const vaccine = { name: "Rabies", administeredDate: day(-90) };
  const med = {
    name: "Test course",
    dosage: "1 chew",
    frequency: "Monthly",
    startDate: day(-1),
  };
  const log = { weightKg: 22, recordedDate: day(-1) };
  for (const [path, fields] of Object.entries({
    vaccinations: vaccine,
    medications: med,
    weights: log,
  })) {
    await request(path, "GET", undefined, null, 401);
    await request(path, "POST", { petId, ...fields }, other, 404);
    await request(path + "?petId=" + petId, "GET", undefined, other, 404);
    const record = await add(path, fields);
    const url = path + "/" + record._id;
    await request(url, "PATCH", fields, other, 404);
    await request(url, "PATCH", { petId: foreign }, owner, 404);
    await request(url, "DELETE", undefined, other, 404);
    const edits =
      path === "vaccinations"
        ? { name: "DHPP" }
        : path === "weights"
          ? { weightKg: 25 }
          : { isActive: false };
    await request(url, "PATCH", edits, owner);
    const [key] = Object.keys(edits);
    assert.equal((await get(path))[0][key], edits[key]);
    if (path === "weights") await weight(25);
    if (path === "medications")
      assert.equal(
        (await request("medications?activeOnly=true", "GET", undefined, owner))
          .length,
        0,
      );
    await remove(url);
    assert.equal((await get(path)).length, 0);
  }
  for (const n of [null, 31, -1, 30, 0])
    await add("vaccinations", {
      ...vaccine,
      nextDueDate: n === null ? null : day(n),
    });
  assert.deepEqual(
    (await get("vaccinations")).map((r) => r.status),
    ["OVERDUE", "DUE_SOON", "DUE_SOON", "UPCOMING", "COMPLETED"],
  );
  await add("medications", med);
  const latest = await add("weights", log);
  await add("weights", { weightKg: 20, recordedDate: day(-30) });
  await weight(22);
  assert.deepEqual(
    (await get("weights")).map((w) => w.weightKg),
    [20, 22],
  );
  await remove("weights/" + latest._id);
  await weight(20);
  await request("weights", "POST", { petId, ...log, weightKg: 0 }, owner, 400);
  await request(
    "vaccinations",
    "POST",
    { petId, ...vaccine, nextDueDate: "2027-02-29" },
    owner,
    400,
  );
  await request(
    "health-vault/summary?petId=" + petId,
    "GET",
    undefined,
    other,
    404,
  );
  assert.deepEqual(await get("health-vault/summary"), {
    overdueVaccines: 1,
    dueSoonVaccines: 2,
    activeMedications: 1,
    latestWeights: [{ petId, weightKg: 20, recordedDate: day(-30) }],
  });
  await remove("pets/" + petId);
  for (const path of ["vaccinations", "medications", "weights"])
    assert.deepEqual(await request(path, "GET", undefined, owner), []);
});

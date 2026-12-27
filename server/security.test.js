import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import mongoose from "mongoose";
import app from "./app.js";
import User from "./models/User.js";

test("security headers, sessions, pet isolation, uploads and request limits", async (t) => {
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
  const base = "http://127.0.0.1:" + server.address().port;
  async function request(
    path,
    status = 200,
    method = "GET",
    data,
    token,
    headers = {},
  ) {
    const multipart = data instanceof FormData;
    const response = await fetch(base + "/api/" + path, {
      method,
      headers: {
        ...(multipart ? {} : { "Content-Type": "application/json" }),
        ...(token ? { authorization: "Bearer " + token } : {}),
        ...headers,
      },
      body: multipart ? data : JSON.stringify(data),
    });
    assert.equal(response.status, status, path + " " + response.status);
    const raw = await response.text();
    assert.doesNotMatch(
      raw,
      /passwordHash|refreshTokens|node_modules|\bat file:|private-example/,
    );
    return { headers: response.headers, data: raw && JSON.parse(raw) };
  }
  const check = await request("health");
  assert.deepEqual(check.data, { status: "ok", db: "connected" });
  assert.equal(check.headers.get("x-content-type-options"), "nosniff");
  assert.equal(check.headers.get("x-powered-by"), null);
  assert.ok(check.headers.has("content-security-policy"));
  assert.ok(check.headers.has("ratelimit"));
  await request("auth/logout", 403, "POST", {}, null, {
    origin: "https://untrusted.invalid",
  });
  await request("auth/login", 413, "POST", { password: "x".repeat(1048576) });
  const credentials = {
    name: "Test",
    email: "owner@example.test",
    password: randomUUID(),
  };
  const first = await request("auth/register", 201, "POST", credentials);
  const owner = first.data.accessToken;
  const cookie = first.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly/);
  const user = await User.findById(first.data.user._id).select(
    "+passwordHash +refreshTokens",
  );
  assert.ok(user.passwordHash && user.refreshTokens.length);
  assert.doesNotMatch(JSON.stringify(user), /passwordHash|refreshTokens/);
  const opts = { cookie: cookie.split(";")[0] };
  await request("auth/refresh", 200, "POST", {}, null, opts);
  await request("auth/logout", 204, "POST", {}, null, opts);
  await request("auth/refresh", 401, "POST", {}, null, opts);
  const other = (
    await request("auth/register", 201, "POST", {
      ...credentials,
      email: "other@example.test",
    })
  ).data.accessToken;
  const upload = (bytes, type) => {
    const form = new FormData();
    form.set("name", "Test dog");
    form.set("species", "Dog");
    form.set("photo", new Blob([bytes], { type }), "photo.jpg");
    return form;
  };
  for (const [bytes, type] of [
    ["private-example", "text/plain"],
    ["private-example", "image/jpeg"],
    [new Uint8Array(5242881), "image/jpeg"],
  ]) {
    await request("pets", 400, "POST", upload(bytes, type), owner);
  }
  const jpg = await readFile(
    new URL("../client/public/maple.jpg", import.meta.url),
  );
  const pet = (
    await request("pets", 201, "POST", upload(jpg, "image/jpeg"), owner)
  ).data;
  const photo = await fetch(base + pet.photo);
  assert.equal(
    photo.headers.get("cross-origin-resource-policy"),
    "cross-origin",
  );
  assert.equal(photo.headers.get("content-type"), "image/webp");
  await photo.arrayBuffer();
  const path = "pets/" + pet._id;
  for (const method of ["GET", "DELETE", "PATCH"])
    await request(
      path,
      404,
      method,
      method === "PATCH" ? { name: "wrong" } : undefined,
      other,
    );
  assert.deepEqual(
    (await request("pets", 200, "GET", undefined, other)).data,
    [],
  );
  await request(path, 400, "PATCH", { species: "private-example" }, owner);
  await request(path, 204, "DELETE", undefined, owner);
  assert.equal((await fetch(base + pet.photo)).status, 404);
  for (let i = 0; i < 20; i++)
    await request("assistant/chat", 404, "POST", {}, owner);
  await request("assistant/chat", 429, "POST", {}, owner);
  await request("assistant/chat", 404, "POST", {}, other);
  for (let i = 0; i < 13; i++) await request("auth/login", 401, "POST", {});
  await request("auth/register", 429, "POST", {});
});

import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { randomBytes, createHash } from "node:crypto";
import User from "../models/User.js";
import { fail } from "../middleware/errors.js";
const hash = (value) => createHash("sha256").update(value).digest("hex");
const cookie = {
  httpOnly: true,
  sameSite: process.env.CROSS_SITE_COOKIE === "true" ? "none" : "lax",
  secure:
    process.env.NODE_ENV === "production" ||
    process.env.CROSS_SITE_COOKIE === "true",
  path: "/api/auth",
};
const profile = ({ _id, name, email, avatar }) => ({
  _id,
  name,
  email,
  avatar,
});
function issue(user, res) {
  const accessToken = jwt.sign({}, process.env.JWT_SECRET, {
    subject: user.id,
    expiresIn: "15m",
  });
  res.json({ accessToken, user: profile(user) });
}
async function session(user, res) {
  const token = Date.now() + "." + randomBytes(48).toString("hex");
  await User.updateOne(
    { _id: user.id },
    { $push: { refreshTokens: { $each: [hash(token)], $slice: -10 } } },
  );
  res.cookie("refresh", token, { ...cookie, maxAge: 604800000 });
  issue(user, res);
}
export async function authenticate(req, res, next) {
  let id;
  try {
    id = jwt.verify(
      req.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1],
      process.env.JWT_SECRET,
    ).sub;
  } catch {
    fail(401, "Sign in required");
  }
  req.user = await User.findById(id);
  if (!req.user) fail(401, "Sign in required");
  next();
}
export async function register(req, res) {
  const { name, email, password } = req.body || {};
  if (
    typeof password !== "string" ||
    Buffer.byteLength(password) > 72 ||
    password.length < 8
  )
    fail(400, "Use at least 8 characters and at most 72 bytes");
  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
  });
  await session(user, res.status(201));
}
export async function login(req, res) {
  const { email, password } = req.body || {};
  const user =
    typeof email === "string" &&
    (await User.findOne({ email }).select("+passwordHash"));
  if (
    !user ||
    typeof password !== "string" ||
    Buffer.byteLength(password) > 72 ||
    !(await bcrypt.compare(password, user.passwordHash))
  )
    fail(401, "Incorrect email or password");
  await session(user, res);
}
export async function refresh(req, res) {
  const token = req.cookies.refresh;
  if (!token && req.query.optional === "true") return res.sendStatus(204);
  const user =
    typeof token === "string" &&
    Number(token.split(".")[0]) + 604800000 > Date.now() &&
    (await User.findOne({ refreshTokens: hash(token) }));
  if (!user) fail(401, "Please sign in again");
  issue(user, res);
}
export async function logout(req, res) {
  if (typeof req.cookies.refresh === "string")
    await User.updateOne(
      { refreshTokens: hash(req.cookies.refresh) },
      { $pull: { refreshTokens: hash(req.cookies.refresh) } },
    );
  res.clearCookie("refresh", cookie).sendStatus(204);
}
export const me = (req, res) => res.json(profile(req.user));

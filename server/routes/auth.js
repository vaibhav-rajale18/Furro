import { authLimit } from "../middleware/security.js";
import { Router } from "express";
import * as auth from "../controllers/auth.js";
export default Router()
  .post("/register", authLimit, auth.register)
  .post("/login", authLimit, auth.login)
  .post("/refresh", auth.refresh)
  .post("/logout", auth.logout)
  .get("/me", auth.authenticate, auth.me);

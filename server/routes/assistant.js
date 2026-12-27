import { chatLimit } from "../middleware/security.js";
import { Router } from "express";
import { authenticate } from "../controllers/auth.js";
import { history, chat, clear } from "../controllers/assistant.js";
export default Router()
  .use(authenticate)
  .get("/history", history)
  .post("/chat", chatLimit, chat)
  .delete("/history", clear);

import { Router } from "express";
import { authenticate } from "../controllers/auth.js";
import { actions, today } from "../controllers/schedule.js";
import Meal from "../models/MealSchedule.js";
import Reminder from "../models/Reminder.js";
const router = Router();
for (const [path, Model] of [
  ["/meals", Meal],
  ["/reminders", Reminder],
]) {
  const { list, save, toggle, destroy } = actions(Model);
  router.use(
    path,
    Router()
      .use(authenticate)
      .get("/", list)
      .post("/", save)
      .patch("/:id", save)
      .patch("/:id/toggle", toggle)
      .delete("/:id", destroy),
  );
}
export default router.get("/schedule/today", authenticate, today);

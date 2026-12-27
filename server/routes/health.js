import { Router } from "express";
import { authenticate } from "../controllers/auth.js";
import { resources, actions, summary } from "../controllers/health.js";
const router = Router();
for (const [path, Model] of Object.entries(resources)) {
  const { list, save, destroy } = actions(Model);
  router.use(
    "/" + path,
    Router()
      .use(authenticate)
      .get("/", list)
      .post("/", save)
      .patch("/:id", save)
      .delete("/:id", destroy),
  );
}
export default router.get("/health-vault/summary", authenticate, summary);

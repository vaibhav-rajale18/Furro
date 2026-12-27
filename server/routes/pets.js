import { Router } from "express";
import { authenticate } from "../controllers/auth.js";
import { upload } from "../utils/photos.js";
import { list, owned, save, destroy } from "../controllers/pets.js";
export default Router()
  .use(authenticate)
  .get("/", list)
  .get("/:id", owned, (req, res) => res.json(req.pet))
  .post("/", upload, save)
  .patch("/:id", owned, upload, save)
  .delete("/:id", owned, destroy);

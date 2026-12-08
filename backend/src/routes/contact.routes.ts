import { Router } from "express";
import { handleContact } from "../controllers/contact.controller";
import { contactLimiter } from "../middlewares/rateLimit";

const router = Router();

router.post("/contact", contactLimiter, handleContact);

export default router;

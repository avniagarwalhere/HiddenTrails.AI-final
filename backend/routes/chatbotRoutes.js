/**
 * Chatbot Routes
 * ----------------
 * POST /chat     — Send a message (backwards compatible with existing frontend)
 * POST /chatbot  — Send a message (new RESTful alias)
 * POST /chat/clear — Clear conversation history
 */
import { Router } from "express";
import { handleChat, handleClearChat } from "../controllers/chatbotController.js";

import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

router.post("/chat", requireAuth, handleChat);
router.post("/chatbot", requireAuth, handleChat);
router.post("/chat/clear", requireAuth, handleClearChat);

export default router;

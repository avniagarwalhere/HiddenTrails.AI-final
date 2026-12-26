/**
 * Gemini API Configuration
 * -------------------------
 * Used for photo verification through Gemini's OpenAI-compatible endpoint.
 * Optional: without GEMINI_API_KEY, photo checks use Groq only.
 */

import dotenv from "dotenv";
dotenv.config();

export const GEMINI_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
export const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
export const GEMINI_VISION_MODEL = "gemini-3.5-flash-lite";

export function getGeminiHeaders() {
  return {
    Authorization: `Bearer ${GEMINI_API_KEY}`,
    "Content-Type": "application/json",
  };
}

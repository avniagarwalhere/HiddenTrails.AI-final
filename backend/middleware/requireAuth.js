/**
 * Login check for the API.
 * The browser sends the Firebase ID token; the verified uid becomes req.userId.
 * Never trust a user ID that comes from the request body, query or URL.
 */

import { admin } from "../config/firebase.js";

export async function requireAuth(req, res, next) {
  const token = (req.headers.authorization || "").match(/^Bearer (.+)$/)?.[1];
  if (!token) return res.status(401).json({ error: "Please log in first" });

  try {
    req.userId = (await admin.auth().verifyIdToken(token)).uid;
  } catch {
    return res.status(401).json({ error: "Your login has expired. Please log in again." });
  }
  next();
}

/** For routes with :userId in the URL: people can only reach their own data. */
export function requireSelf(req, res, next) {
  if (req.params.userId !== req.userId) {
    return res.status(403).json({ error: "You can only access your own data" });
  }
  next();
}

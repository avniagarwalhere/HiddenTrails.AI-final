/** Helpers shared by the pages. */
(() => {
  const API_BASE = "http://localhost:5000";

  // Call the backend as the logged-in user
  window.apiFetch = async (auth, path, options = {}) => {
    const token = await auth.currentUser.getIdToken();
    return fetch(API_BASE + path, {
      ...options,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    });
  };

  // Make any value safe to place inside HTML, including inside attributes
  const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  window.escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ENTITIES[c]);
})();

/** Helpers shared by the pages. */
(() => {
  // Hosted: the server that sent this page is also the API.
  // Opened as a file or through Live Server: use the local backend.
  const isLocal = ["", "localhost", "127.0.0.1"].includes(location.hostname);
  window.API_BASE = isLocal ? "http://localhost:5000" : location.origin;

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

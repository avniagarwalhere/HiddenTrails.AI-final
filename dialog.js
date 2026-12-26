/**
 * Site-wide dialog box.
 *   alert("...")              shows a styled message; `await` it before leaving the page
 *   await showConfirm("...")  resolves to true or false
 */
(() => {
  const AUTH_ERRORS = {
    "invalid-credential": ["Couldn't log you in", "The email or password is incorrect. If you're new here, create an account first."],
    "user-not-found": ["Account not found", "There's no account with this email. Create one to get started."],
    "wrong-password": ["Couldn't log you in", "The password is incorrect. Try again or reset it."],
    "invalid-email": ["Check your email", "That email address doesn't look right."],
    "email-already-in-use": ["Account already exists", "This email is already registered. Log in instead."],
    "weak-password": ["Password too weak", "Choose a longer, stronger password."],
    "too-many-requests": ["Too many attempts", "Wait a few minutes, then try again."],
    "network-request-failed": ["No connection", "Check your internet connection and try again."],
    "user-disabled": ["Account disabled", "This account has been turned off."],
  };

  const TYPES = {
    error: { icon: "fa-circle-exclamation", color: "#dc2626", bg: "#fee2e2", title: "Something went wrong" },
    success: { icon: "fa-circle-check", color: "#16a34a", bg: "#dcfce7", title: "All done" },
    info: { icon: "fa-circle-info", color: "#d97706", bg: "#fef3c7", title: "Please check" },
    confirm: { icon: "fa-circle-question", color: "#16a34a", bg: "#dcfce7", title: "Are you sure?" },
  };

  const style = document.createElement("style");
  style.textContent = `
    .ht-dialog { margin: auto; padding: 32px; width: min(400px, calc(100vw - 32px)); border: 0; border-radius: 24px;
      background: #fff; color: #1f2937; text-align: center; font-family: inherit; box-shadow: 0 25px 60px rgba(0,0,0,.35); }
    .ht-dialog[open] { animation: ht-in .18s ease-out; }
    .ht-dialog::backdrop { background: rgba(0,0,0,.6); backdrop-filter: blur(4px); }
    .ht-dialog .ht-icon { width: 56px; height: 56px; margin: 0 auto 16px; border-radius: 50%; display: flex;
      align-items: center; justify-content: center; font-size: 26px; }
    .ht-dialog h2 { margin: 0 0 8px; font-size: 20px; font-weight: 700; color: #1f2937; }
    .ht-dialog p { margin: 0 0 24px; font-size: 15px; line-height: 1.5; color: #4b5563; white-space: pre-line; overflow-wrap: anywhere; }
    .ht-dialog .ht-actions { display: flex; gap: 12px; }
    .ht-dialog button { flex: 1; padding: 12px 16px; border: 0; border-radius: 12px; font: inherit; font-size: 15px;
      font-weight: 700; cursor: pointer; background: #16a34a; color: #fff; }
    .ht-dialog button:hover { background: #15803d; }
    .ht-dialog button.ht-secondary { background: #f3f4f6; color: #374151; }
    .ht-dialog button.ht-secondary:hover { background: #e5e7eb; }
    .ht-dialog button:focus-visible { outline: 3px solid #86efac; outline-offset: 2px; }
    @keyframes ht-in { from { opacity: 0; transform: translateY(8px) scale(.97); } }
    @media (prefers-reduced-motion: reduce) { .ht-dialog[open] { animation: none; } }`;
  document.head.appendChild(style);

  function describe(raw) {
    const text = String(raw);
    const code = text.match(/auth\/([\w-]+)/)?.[1];
    if (code) {
      const [title, message] = AUTH_ERRORS[code] || [TYPES.error.title, "Please try again in a moment."];
      return { type: "error", title, message, code };
    }
    const type = /✅|🎉|💎|🔄/u.test(text) ? "success"
      : /error|failed|went wrong/i.test(text) ? "error" : "info";
    const message = text.replace(/✅|🎉|💎|🔄|⚠️/gu, "").replace(/^\s*Error:\s*/i, "").trim();
    return { type, title: TYPES[type].title, message };
  }

  function open({ type, title, message, ok = "OK", cancel }) {
    return new Promise((resolve) => {
      const t = TYPES[type];
      const box = document.createElement("dialog");
      box.className = "ht-dialog";
      box.setAttribute("aria-labelledby", "ht-title");
      box.setAttribute("aria-describedby", "ht-message");
      box.innerHTML = `
        <div class="ht-icon" style="color:${t.color};background:${t.bg}"><i class="fa-solid ${t.icon}" aria-hidden="true"></i></div>
        <h2 id="ht-title"></h2><p id="ht-message"></p><div class="ht-actions"></div>`;
      box.querySelector("h2").textContent = title || t.title;
      box.querySelector("p").textContent = message;

      const addButton = (label, value, className) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.className = className;
        button.addEventListener("click", () => box.close(value));
        box.querySelector(".ht-actions").appendChild(button);
        return button;
      };
      if (cancel) addButton(cancel, "cancel", "ht-secondary");
      const okButton = addButton(ok, "ok", "");

      // Escape closes the box with an empty returnValue
      box.addEventListener("close", () => {
        box.remove();
        resolve(box.returnValue);
      });
      document.body.appendChild(box);
      box.showModal();
      okButton.focus();
    });
  }

  // Show one box at a time, in order
  let queue = Promise.resolve();
  const enqueue = (options) => (queue = queue.then(() => open(options)));

  window.alert = async (raw) => {
    const info = describe(raw);
    const onLogin = location.pathname.endsWith("auth.html");
    if (onLogin && ["invalid-credential", "user-not-found"].includes(info.code)) {
      const choice = await enqueue({ ...info, ok: "Try again", cancel: "Create account" });
      if (choice === "cancel") location.href = "signup.html";
      return;
    }
    await enqueue(info);
  };

  window.showConfirm = async (message, ok = "Continue") =>
    (await enqueue({ type: "confirm", message, ok, cancel: "Cancel" })) === "ok";
})();

/**
 * ============================================================================
 * PRISM AI — LANDING PAGE CONTROLLER (index.html)
 * ============================================================================
 */

(function (global) {
  "use strict";

  const PrismAI = (global.PrismAI = global.PrismAI || {});

  function $(id) {
    return document.getElementById(id);
  }

  function initLanding() {
    const user = PrismAI.auth && PrismAI.auth.getCurrentUser();
    const userPill = $("landing-user-pill");
    const signinLink = $("landing-signin-link");
    const workspaceLink = $("landing-workspace-link");

    if (user && userPill && signinLink && workspaceLink) {
      userPill.textContent = user.name + " (" + (user.provider || "email") + ")";
      userPill.hidden = false;
      signinLink.textContent = "Account";
      workspaceLink.textContent = "Open Workspace →";
    }

    document.querySelectorAll(".copy-text-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const text = btn.getAttribute("data-copy") || "";
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            const prev = btn.textContent;
            btn.textContent = "Copied!";
            setTimeout(function () {
              btn.textContent = prev;
            }, 1200);
          });
        }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", initLanding);
})(window);

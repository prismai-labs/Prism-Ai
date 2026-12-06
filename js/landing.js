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
      workspaceLink.textContent = "Interactive Demo →";
    }

    const menuToggle = document.querySelector("[data-menu-toggle]");
    const menu = document.getElementById("site-primary-nav");
    function setMenuOpen(open) {
      if (!menuToggle || !menu) return;
      menu.classList.toggle("is-open", open);
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.textContent = open ? "Close" : "Menu";
    }
    if (menuToggle && menu) {
      menuToggle.addEventListener("click", function () {
        setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true");
      });
      menu.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () { setMenuOpen(false); });
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") { setMenuOpen(false); menuToggle.focus(); }
      });
      document.addEventListener("click", function (event) {
        if (!menu.contains(event.target) && !menuToggle.contains(event.target)) setMenuOpen(false);
      });
    }

    document.querySelectorAll(".copy-text-btn").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        const text = btn.getAttribute("data-copy") || "";
        const status = $("landing-status");
        try {
          if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("Clipboard is unavailable.");
          await navigator.clipboard.writeText(text);
          if (status) status.textContent = "Copied to clipboard.";
          const prev = btn.textContent;
          btn.textContent = "Copied!";
          setTimeout(function () { btn.textContent = prev; }, 1200);
        } catch (_error) {
          if (status) status.textContent = "Could not copy automatically. Select and copy the text manually.";
        }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", initLanding);
})(window);

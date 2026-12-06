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
    const siteHeader = document.querySelector(".site-header");

    function setMenuOpen(open) {
      if (!menuToggle || !menu) return;
      menu.classList.toggle("is-open", open);
      if (siteHeader) siteHeader.classList.toggle("menu-open", open);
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
        if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
          setMenuOpen(false);
          menuToggle.focus();
        }
      });
      document.addEventListener("click", function (event) {
        if (!menu.contains(event.target) && !menuToggle.contains(event.target)) setMenuOpen(false);
      });
      if (typeof global.matchMedia === "function") {
        const wideScreen = global.matchMedia("(min-width: 1101px)");
        const closeOnWideScreen = function (event) {
          if (event.matches) setMenuOpen(false);
        };
        if (typeof wideScreen.addEventListener === "function") wideScreen.addEventListener("change", closeOnWideScreen);
        else if (typeof wideScreen.addListener === "function") wideScreen.addListener(closeOnWideScreen);
      }
    }

    // Keep the sticky header visually quiet at the top and more defined while scrolling.
    if (siteHeader && typeof global.addEventListener === "function") {
      const updateHeader = function () {
        siteHeader.classList.toggle("is-scrolled", (global.scrollY || 0) > 10);
      };
      updateHeader();
      global.addEventListener("scroll", updateHeader, { passive: true });
    }

    // Reveal lower-page content as it enters view. If motion is reduced or the
    // browser lacks IntersectionObserver, the page remains fully visible.
    const reducedMotion = typeof global.matchMedia === "function" &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reducedMotion && typeof global.IntersectionObserver === "function" && document.documentElement) {
      const revealTargets = document.querySelectorAll(
        ".content-shell > .shell-header, .content-shell .info-card, .content-shell .doc-tile, .content-shell .callout-strip"
      );
      revealTargets.forEach(function (element, index) {
        element.classList.add("prism-reveal");
        element.style.setProperty("--reveal-delay", (index % 3) * 70 + "ms");
      });
      document.documentElement.classList.add("prism-motion-ready");
      const revealObserver = new global.IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      }, { rootMargin: "0px 0px -7% 0px", threshold: 0.12 });
      revealTargets.forEach(function (element) { revealObserver.observe(element); });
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

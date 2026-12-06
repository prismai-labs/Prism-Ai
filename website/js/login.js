/**
 * ============================================================================
 * PRISM AI — DEDICATED LOGIN & REGISTER PAGE CONTROLLER (login.html)
 * ============================================================================
 */

(function (global) {
  "use strict";

  const PrismAI = (global.PrismAI = global.PrismAI || {});

  const state = {
    authTab: "signin",
    activeOAuthProvider: "google"
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showAuthFeedback(message, isSuccess) {
    const box = $("auth-feedback");
    if (!message) {
      box.hidden = true;
      box.textContent = "";
      box.classList.remove("success");
      return;
    }
    box.textContent = message;
    box.classList.toggle("success", Boolean(isSuccess));
    box.hidden = false;
  }

  function switchAuthTab(mode) {
    state.authTab = mode === "register" ? "register" : "signin";
    const isRegister = state.authTab === "register";

    $("tab-signin").classList.toggle("active", !isRegister);
    $("tab-signin").setAttribute("aria-selected", String(!isRegister));
    $("tab-register").classList.toggle("active", isRegister);
    $("tab-register").setAttribute("aria-selected", String(isRegister));

    $("name-field-group").hidden = !isRegister;
    $("auth-password").setAttribute("autocomplete", isRegister ? "new-password" : "current-password");
    $("auth-submit-btn").textContent = isRegister ? "Create Prism Account" : "Sign In to Prism";
    showAuthFeedback("");
  }

  function redirectToWorkspace() {
    global.location.href = "workspace.html";
  }

  function openOAuthModal(provider) {
    state.activeOAuthProvider = provider;
    const labels = {
      google: "Google",
      microsoft: "Microsoft",
      github: "GitHub"
    };
    const label = labels[provider] || provider;

    $("oauth-modal-eyebrow").textContent = label.toUpperCase() + " OAUTH CONNECT";
    $("oauth-modal-title").textContent = "Continue with " + label;

    const accounts = PrismAI.auth.getOAuthAccounts(provider);
    const listEl = $("oauth-accounts-list");
    listEl.innerHTML = "";

    accounts.forEach(function (acc) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "oauth-account-btn";
      btn.innerHTML =
        '<div class="oauth-account-left">' +
        '<div class="user-avatar">' +
        escapeHtml(acc.initials) +
        "</div>" +
        "<div>" +
        '<div class="oauth-account-name">' +
        escapeHtml(acc.name) +
        "</div>" +
        '<div class="oauth-account-email">' +
        escapeHtml(acc.email) +
        "</div>" +
        "</div>" +
        "</div>" +
        '<span class="provider-badge">' +
        escapeHtml(acc.plan) +
        "</span>";

      btn.addEventListener("click", async function () {
        const user = await PrismAI.auth.completeOAuthLogin(provider, acc);
        if (user) {
          redirectToWorkspace();
        }
      });

      listEl.appendChild(btn);
    });

    $("oauth-custom-name").value = "";
    $("oauth-custom-email").value = "";
    $("oauth-custom-email").placeholder =
      provider === "microsoft"
        ? "name@outlook.com"
        : provider === "github"
        ? "handle@users.noreply.github.com"
        : "name@gmail.com";

    $("oauth-modal").hidden = false;
  }

  function initLogin() {
    const config = PrismAI.api.getConfig();
    $("auth-mode-badge").textContent = config.modes.auth === "live" ? "Live Auth" : "Mock Auth Active";

    const currentUser = PrismAI.auth.getCurrentUser();
    if (currentUser) {
      showAuthFeedback(
        "Currently signed in as " + currentUser.name + " (" + currentUser.email + "). Sign in below to switch accounts.",
        true
      );
    }

    document.querySelectorAll(".auth-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        switchAuthTab(tab.dataset.authMode);
      });
    });

    $("toggle-password-btn").addEventListener("click", function () {
      const pw = $("auth-password");
      const show = pw.type === "password";
      pw.type = show ? "text" : "password";
      $("toggle-password-btn").textContent = show ? "Hide" : "Show";
    });

    $("fill-demo-btn").addEventListener("click", function () {
      switchAuthTab("signin");
      $("auth-email").value = "demo@prismai.app";
      $("auth-password").value = "Password123!";
      showAuthFeedback("Fake demo credentials filled. Click Sign In to enter.", true);
    });

    $("instant-demo-btn").addEventListener("click", async function () {
      await PrismAI.auth.signInWithEmail("demo@prismai.app", "Password123!");
      redirectToWorkspace();
    });

    $("auth-form").addEventListener("submit", async function (e) {
      e.preventDefault();
      showAuthFeedback("");
      try {
        if (state.authTab === "register") {
          await PrismAI.auth.registerWithEmail(
            $("auth-name").value,
            $("auth-email").value,
            $("auth-password").value
          );
        } else {
          await PrismAI.auth.signInWithEmail(
            $("auth-email").value,
            $("auth-password").value
          );
        }
        redirectToWorkspace();
      } catch (err) {
        showAuthFeedback(err.message, false);
      }
    });

    document.querySelectorAll("[data-oauth-provider]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openOAuthModal(btn.dataset.oauthProvider);
      });
    });

    $("close-oauth-modal").addEventListener("click", function () {
      $("oauth-modal").hidden = true;
    });

    $("oauth-modal").addEventListener("click", function (e) {
      if (e.target === $("oauth-modal")) {
        $("oauth-modal").hidden = true;
      }
    });

    $("oauth-custom-form").addEventListener("submit", async function (e) {
      e.preventDefault();
      try {
        const user = await PrismAI.auth.completeOAuthLogin(state.activeOAuthProvider, {
          name: $("oauth-custom-name").value,
          email: $("oauth-custom-email").value
        });
        if (user) {
          redirectToWorkspace();
        }
      } catch (err) {
        alert(err.message);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", initLogin);
})(window);

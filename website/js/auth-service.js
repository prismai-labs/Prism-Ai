/**
 * ============================================================================
 * PRISM AI — AUTHENTICATION SERVICE (EMAIL/PASSWORD + GOOGLE / MICROSOFT / GITHUB)
 * ============================================================================
 */

(function (global) {
  "use strict";

  const PrismAI = (global.PrismAI = global.PrismAI || {});

  function computeInitials(name, email) {
    const source = (name || email || "PA").trim();
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }

  function sanitizeUser(user) {
    if (!user) return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      provider: user.provider || "email",
      role: user.role || "Researcher",
      plan: user.plan || "Chat + Studio",
      initials: user.initials || computeInitials(user.name, user.email)
    };
  }

  async function signInWithEmail(email, password) {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const cleanPassword = String(password || "");

    if (!normalizedEmail || !cleanPassword) {
      throw new Error("Please enter both your email address and password.");
    }

    const config = PrismAI.api.getConfig();
    if (config.modes.auth === "live") {
      const response = await PrismAI.api.loginWithEmailLive(normalizedEmail, cleanPassword);
      const user = sanitizeUser(response.user || response);
      PrismAI.mockDb.saveSession(user);
      return user;
    }

    const users = PrismAI.mockDb.getUsers();
    const match = users.find(function (u) {
      return u.email.toLowerCase() === normalizedEmail;
    });

    if (!match || match.password !== cleanPassword) {
      throw new Error(
        "Invalid credentials. Try demo@prismai.app / Password123! or create a new account."
      );
    }

    const sessionUser = sanitizeUser(match);
    PrismAI.mockDb.saveSession(sessionUser);
    return sessionUser;
  }

  async function registerWithEmail(name, email, password) {
    const cleanName = String(name || "").trim();
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const cleanPassword = String(password || "");

    if (!cleanName) {
      throw new Error("Please enter your full name.");
    }
    if (!normalizedEmail || normalizedEmail.indexOf("@") === -1) {
      throw new Error("Please enter a valid email address.");
    }
    if (cleanPassword.length < 6) {
      throw new Error("Password must be at least 6 characters long.");
    }

    const config = PrismAI.api.getConfig();
    if (config.modes.auth === "live") {
      const response = await PrismAI.api.registerWithEmailLive({
        name: cleanName,
        email: normalizedEmail,
        password: cleanPassword
      });
      const user = sanitizeUser(response.user || response);
      PrismAI.mockDb.saveSession(user);
      return user;
    }

    const users = PrismAI.mockDb.getUsers();
    const duplicate = users.some(function (u) {
      return u.email.toLowerCase() === normalizedEmail;
    });

    if (duplicate) {
      throw new Error("An account with this email already exists. Switch to Sign In instead.");
    }

    const newUser = {
      id: "usr_" + Date.now(),
      name: cleanName,
      email: normalizedEmail,
      password: cleanPassword,
      provider: "email",
      role: "Researcher",
      plan: "Chat + Studio",
      initials: computeInitials(cleanName, normalizedEmail)
    };

    users.push(newUser);
    PrismAI.mockDb.saveUsers(users);

    const sessionUser = sanitizeUser(newUser);
    PrismAI.mockDb.saveSession(sessionUser);
    return sessionUser;
  }

  function getOAuthAccounts(provider) {
    return (PrismAI.mockDb.SEED_OAUTH_ACCOUNTS[provider] || []).slice();
  }

  async function completeOAuthLogin(provider, account) {
    const config = PrismAI.api.getConfig();
    if (config.modes.auth === "live") {
      const url = PrismAI.api.buildOAuthAuthorizeUrl(provider, "prism_" + Date.now());
      global.location.href = url;
      return null;
    }

    const cleanName = String((account && account.name) || "").trim();
    const cleanEmail = String((account && account.email) || "").trim().toLowerCase();

    if (!cleanEmail || cleanEmail.indexOf("@") === -1) {
      throw new Error("Please provide a valid email for " + provider + " sign-in.");
    }

    const providerLabels = {
      google: "Google Workspace",
      microsoft: "Microsoft 365",
      github: "GitHub Developer"
    };

    const user = sanitizeUser({
      id: (account && account.id) || "oauth_" + provider + "_" + Date.now(),
      name: cleanName || cleanEmail.split("@")[0],
      email: cleanEmail,
      provider: provider,
      role: (account && account.role) || "Workspace Member",
      plan: (account && account.plan) || providerLabels[provider] || "Connected Account"
    });

    // Ensure OAuth users also exist in mock user directory for session continuity
    const users = PrismAI.mockDb.getUsers();
    if (
      !users.some(function (u) {
        return u.email.toLowerCase() === user.email;
      })
    ) {
      users.push(Object.assign({}, user, { password: null }));
      PrismAI.mockDb.saveUsers(users);
    }

    PrismAI.mockDb.saveSession(user);
    return user;
  }

  function getCurrentUser() {
    return sanitizeUser(PrismAI.mockDb.getSession());
  }

  function signOut() {
    PrismAI.mockDb.saveSession(null);
  }

  PrismAI.auth = {
    signInWithEmail: signInWithEmail,
    registerWithEmail: registerWithEmail,
    getOAuthAccounts: getOAuthAccounts,
    completeOAuthLogin: completeOAuthLogin,
    getCurrentUser: getCurrentUser,
    signOut: signOut
  };
})(window);

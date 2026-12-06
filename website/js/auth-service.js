/**
 * ============================================================================
 * PRISM AI — AUTHENTICATION SERVICE (EMAIL/PASSWORD + GOOGLE / MICROSOFT / GITHUB)
 * ============================================================================
 */

(function (global) {
  "use strict";

  const PrismAI = (global.PrismAI = global.PrismAI || {});
  const ephemeralCredentials = Object.create(null);

  const ALLOWED_PROVIDERS = {
    email: "email",
    google: "google",
    microsoft: "microsoft",
    github: "github"
  };

  function normalizeProvider(rawProvider) {
    return ALLOWED_PROVIDERS[String(rawProvider || "").toLowerCase()] || "email";
  }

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
      provider: normalizeProvider(user.provider),
      role: user.role || "Researcher",
      plan: user.plan || "Chat + Studio",
      initials: user.initials || computeInitials(user.name, user.email)
    };
  }

  async function deriveCredentialDigest(email, secret) {
    if (!global.crypto || !global.crypto.subtle || typeof TextEncoder === "undefined") {
      return null;
    }
    const payload = new TextEncoder().encode("prism-ai-demo-v1:" + email + ":" + secret);
    const buffer = await global.crypto.subtle.digest("SHA-256", payload);
    return Array.from(new Uint8Array(buffer))
      .map(function (b) {
        return b.toString(16).padStart(2, "0");
      })
      .join("");
  }

  async function signInWithEmail(email, password) {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const inputSecret = String(password || "");

    if (!normalizedEmail || !inputSecret) {
      throw new Error("Please enter both your email address and password.");
    }

    const config = PrismAI.api.getConfig();
    if (config.modes.auth === "live") {
      const response = await PrismAI.api.loginWithEmailLive(normalizedEmail, inputSecret);
      const user = sanitizeUser(response.user || response);
      PrismAI.mockDb.saveSession(user);
      return user;
    }

    const users = PrismAI.mockDb.getUsers();
    const match = users.find(function (u) {
      return u.email.toLowerCase() === normalizedEmail;
    });

    const digest = await deriveCredentialDigest(normalizedEmail, inputSecret);
    let verified = false;
    if (match && digest && match.credentialDigest) {
      verified = match.credentialDigest === digest;
    } else if (!digest) {
      verified =
        (normalizedEmail === "demo@prismai.app" && inputSecret === "Password123!") ||
        (normalizedEmail === "maya.lin@university.edu" && inputSecret === "Research#42") ||
        (Object.prototype.hasOwnProperty.call(ephemeralCredentials, normalizedEmail) &&
          ephemeralCredentials[normalizedEmail] === inputSecret);
    }

    if (!match || !verified) {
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
    const inputSecret = String(password || "");

    if (!cleanName) {
      throw new Error("Please enter your full name.");
    }
    if (!normalizedEmail || normalizedEmail.indexOf("@") === -1) {
      throw new Error("Please enter a valid email address.");
    }
    if (inputSecret.length < 6) {
      throw new Error("Password must be at least 6 characters long.");
    }

    const config = PrismAI.api.getConfig();
    if (config.modes.auth === "live") {
      const response = await PrismAI.api.registerWithEmailLive({
        name: cleanName,
        email: normalizedEmail,
        password: inputSecret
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

    const digest = await deriveCredentialDigest(normalizedEmail, inputSecret);
    if (!digest) {
      ephemeralCredentials[normalizedEmail] = inputSecret;
    }

    const newUser = {
      id: "usr_" + Date.now(),
      name: cleanName,
      email: normalizedEmail,
      credentialDigest: digest || undefined,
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

  function getDemoProviderProfiles(provider) {
    const safeProvider = normalizeProvider(provider);
    return (PrismAI.mockDb.SEED_DIRECTORY_PROFILES[safeProvider] || []).slice();
  }

  async function signInWithProvider(provider, account) {
    const safeProvider = normalizeProvider(provider);
    const config = PrismAI.api.getConfig();
    if (config.modes.auth === "live") {
      const url = PrismAI.api.buildOAuthAuthorizeUrl(safeProvider, "prism_" + Date.now());
      global.location.href = url;
      return null;
    }

    const cleanName = String((account && account.name) || "").trim();
    const cleanEmail = String((account && account.email) || "").trim().toLowerCase();

    if (!cleanEmail || cleanEmail.indexOf("@") === -1) {
      throw new Error("Please provide a valid email for " + safeProvider + " sign-in.");
    }

    const providerLabels = {
      google: "Google Workspace",
      microsoft: "Microsoft 365",
      github: "GitHub Developer"
    };

    const user = sanitizeUser({
      id: (account && account.id) || "sso_" + safeProvider + "_" + Date.now(),
      name: cleanName || cleanEmail.split("@")[0],
      email: cleanEmail,
      provider: safeProvider,
      role: (account && account.role) || "Workspace Member",
      plan: (account && account.plan) || providerLabels[safeProvider] || "Connected Account"
    });

    const users = PrismAI.mockDb.getUsers();
    if (
      !users.some(function (u) {
        return u.email.toLowerCase() === user.email;
      })
    ) {
      users.push(user);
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
    getDemoProviderProfiles: getDemoProviderProfiles,
    signInWithProvider: signInWithProvider,
    getCurrentUser: getCurrentUser,
    signOut: signOut
  };
})(window);

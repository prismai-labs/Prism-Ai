/**
 * ============================================================================
 * PRISM AI — API CONNECTIONS & BACKEND INTEGRATION HUB
 * ============================================================================
 *
 * Dedicated space to wire real API endpoints, local Ollama servers, OAuth
 * credentials, and database connections.
 *
 * Matches Prism AI architecture:
 * - Prism Chat and Prism Studio maintain SEPARATE AI provider settings.
 * - Supports:
 *     1) "mock"   -> Built-in sample responses & fictional sample source cards
 *     2) "ollama" -> Local Ollama server (e.g. http://localhost:11434/api/chat)
 *     3) "cloud"  -> BYOK Cloud providers (Google Gemini, Anthropic, OpenAI) or proxy
 * - Auth & Database currently default to "mock" (js/mock-database.js + localStorage).
 */

(function (global) {
  "use strict";

  const PrismAI = (global.PrismAI = global.PrismAI || {});

  const RUNTIME_OVERRIDE_KEY = "prism_ai_api_runtime_v2";

  /**
   * --------------------------------------------------------------------------
   * 1. CENTRAL API CONFIGURATION SPACE (EDIT HERE WHEN CONNECTING LIVE APIS)
   * --------------------------------------------------------------------------
   */
  const DEFAULT_API_CONFIG = {
    modes: {
      auth: "mock",     // "mock" | "live"
      database: "mock", // "mock" | "live"
      tectonicPdf: "mock" // "mock" | "live"
    },

    // Separate AI settings per application (Prism Chat vs Prism Studio)
    chatAI: {
      mode: "mock", // "mock" | "ollama" | "cloud"
      ollamaUrl: "http://localhost:11434/api/chat",
      ollamaModel: "llama3.2",
      cloudProvider: "openai", // "openai" | "gemini" | "anthropic" | "custom"
      cloudUrl: "https://api.openai.com/v1/chat/completions",
      cloudModel: "gpt-4o-mini",
      cloudApiKey: "", // BYOK: enter only for local testing or authenticate via your backend proxy
      systemPrompt:
        "You are Prism Chat AI, a rigorous research assistant for projects, conversations, and Markdown notes."
    },

    studioAI: {
      mode: "mock", // "mock" | "ollama" | "cloud"
      ollamaUrl: "http://localhost:11434/api/chat",
      ollamaModel: "llama3.2",
      cloudProvider: "openai", // Match the OpenAI-compatible endpoint configured below.
      cloudUrl: "https://api.openai.com/v1/chat/completions",
      cloudModel: "gpt-4o-mini",
      cloudApiKey: "", // Separate BYOK slot for Prism Studio
      systemPrompt:
        "You are Prism Studio AI, an academic writing and LaTeX/BibTeX assistant for papers and presentations."
    },

    // OAuth Client Credentials (Google, Microsoft, GitHub)
    oauth: {
      redirectUri:
        typeof window !== "undefined" && window.location
          ? window.location.origin + "/auth/callback"
          : "http://localhost:3000/auth/callback",

      google: {
        enabled: true,
        clientId: "YOUR_GOOGLE_OAUTH_CLIENT_ID.apps.googleusercontent.com",
        authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
        scope: "openid email profile"
      },

      microsoft: {
        enabled: true,
        clientId: "YOUR_MICROSOFT_APP_CLIENT_ID",
        tenantId: "common",
        authUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
        scope: "openid profile email User.Read"
      },

      github: {
        enabled: true,
        clientId: "YOUR_GITHUB_OAUTH_CLIENT_ID",
        authUrl: "https://github.com/login/oauth/authorize",
        scope: "read:user user:email"
      }
    },

    // Backend Database & Auth REST API Endpoints
    database: {
      baseUrl: "https://your-backend-api.example.com/api",
      anonOrPublicKey: "",
      endpoints: {
        login: "/auth/login",
        register: "/auth/register",
        oauthExchange: "/auth/oauth",
        logout: "/auth/logout",
        currentUser: "/auth/me",
        projects: "/projects",
        conversations: "/conversations",
        messages: "/messages",
        notes: "/notes",
        documents: "/studio/documents",
        references: "/studio/references"
      }
    },

    // Tectonic / LaTeX -> PDF Service Endpoint (optional server compilation)
    tectonicPdf: {
      compileUrl: "https://your-backend-api.example.com/api/tectonic/compile"
    }
  };

  function getApiConfig() {
    const config = JSON.parse(JSON.stringify(DEFAULT_API_CONFIG));
    try {
      const raw = global.sessionStorage && global.sessionStorage.getItem(RUNTIME_OVERRIDE_KEY);
      if (raw) {
        const overrides = JSON.parse(raw);
        if (overrides.chatAI) {
          Object.assign(config.chatAI, overrides.chatAI);
        }
        if (overrides.studioAI) {
          Object.assign(config.studioAI, overrides.studioAI);
        }
        if (overrides.databaseUrl) {
          config.database.baseUrl = overrides.databaseUrl;
        }
      }
    } catch (_err) {
      // Ignore storage access errors
    }
    return config;
  }

  function saveRuntimeOverrides(overrides) {
    try {
      if (global.sessionStorage) {
        const prevRaw = global.sessionStorage.getItem(RUNTIME_OVERRIDE_KEY);
        const prev = prevRaw ? JSON.parse(prevRaw) : {};
        const merged = Object.assign({}, prev, overrides);
        global.sessionStorage.setItem(RUNTIME_OVERRIDE_KEY, JSON.stringify(merged));
      }
      return true;
    } catch (_err) {
      return false;
    }
  }

  function clearRuntimeOverrides() {
    try {
      if (global.sessionStorage) {
        global.sessionStorage.removeItem(RUNTIME_OVERRIDE_KEY);
      }
    } catch (_err) {
      // Ignore
    }
  }

  async function requestBackend(endpointPath, options) {
    const config = getApiConfig();
    const url = config.database.baseUrl.replace(/\/$/, "") + endpointPath;
    const headers = Object.assign(
      { "Content-Type": "application/json" },
      config.database.anonOrPublicKey
        ? { Authorization: "Bearer " + config.database.anonOrPublicKey }
        : {},
      (options && options.headers) || {}
    );

    const response = await fetch(url, Object.assign({}, options, { headers: headers }));
    if (!response.ok) {
      const text = await response.text();
      throw new Error("API request failed (" + response.status + "): " + text);
    }
    return response.json();
  }

  /**
   * --------------------------------------------------------------------------
   * 2. AI COMPLETION ADAPTER (LOCAL OLLAMA + CLOUD BYOK + MOCK FALLBACK)
   * --------------------------------------------------------------------------
   */
  function parseOllamaEndpoint(rawUrl) {
    let parsed;
    try {
      parsed = new URL(String(rawUrl || "").trim());
    } catch (_err) {
      throw new Error("Enter a valid Ollama endpoint URL.");
    }
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    const loopback = host === "localhost" || host.endsWith(".localhost") || host === "127.0.0.1" || host === "::1";
    if (parsed.username || parsed.password) {
      throw new Error("Ollama endpoint URLs cannot contain embedded credentials.");
    }
    if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && loopback)) {
      throw new Error("Ollama must use HTTPS remotely. HTTP is allowed only for loopback addresses.");
    }
    return { url: parsed.toString(), host: parsed.host, remote: !loopback };
  }

  async function sendToOllama(aiSettings, messages) {
    const endpoint = parseOllamaEndpoint(aiSettings.ollamaUrl);
    if (endpoint.remote) {
      const approved = typeof global.confirm === "function" && global.confirm(
        "Remote AI privacy confirmation\n\nDestination: " + endpoint.host +
        "\n\nYour prompt and recent conversation context will be sent directly to this remote server. Prism does not operate or authenticate it. Continue only if you control or trust this HTTPS server."
      );
      if (!approved) throw new Error("Remote Ollama request was not approved.");
    }
    const response = await fetch(endpoint.url, {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: aiSettings.ollamaModel || "llama3.2",
        stream: false,
        messages: messages
      })
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error("Ollama error (" + response.status + "): " + err);
    }

    const data = await response.json();
    return (data.message && data.message.content) || data.response || "";
  }

  function parseHttpsUrl(rawUrl) {
    try {
      const parsed = new URL(String(rawUrl || "").trim());
      return parsed.protocol === "https:" ? parsed : null;
    } catch (_err) {
      return null;
    }
  }

  function isAllowedHost(hostname, rootDomain) {
    const host = String(hostname || "").toLowerCase();
    return host === rootDomain || host.endsWith("." + rootDomain);
  }

  async function sendToCloud(aiSettings, messages) {
    if (!aiSettings.cloudUrl) {
      throw new Error("Cloud AI mode selected, but no endpoint URL is configured.");
    }

    const provider = aiSettings.cloudProvider || "openai";
    const parsedCloudUrl = parseHttpsUrl(aiSettings.cloudUrl);
    if (!parsedCloudUrl || parsedCloudUrl.username || parsedCloudUrl.password) {
      throw new Error("Cloud AI endpoints must use HTTPS and cannot embed credentials in the URL.");
    }

    // Google Gemini REST format (only when URL host is strictly generativelanguage.googleapis.com over HTTPS)
    if (
      provider === "gemini" &&
      parsedCloudUrl &&
      parsedCloudUrl.hostname.toLowerCase() === "generativelanguage.googleapis.com"
    ) {
      if (aiSettings.cloudApiKey && !parsedCloudUrl.searchParams.has("key")) {
        parsedCloudUrl.searchParams.set("key", aiSettings.cloudApiKey);
      }
      const promptText = messages
        .map(function (m) {
          return m.role.toUpperCase() + ": " + m.content;
        })
        .join("\n\n");

      const res = await fetch(parsedCloudUrl.toString(), {
        method: "POST",
        redirect: "error",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }]
        })
      });
      if (!res.ok) {
        throw new Error("Gemini API error (" + res.status + "): " + (await res.text()));
      }
      const data = await res.json();
      return (
        (data.candidates &&
          data.candidates[0] &&
          data.candidates[0].content &&
          data.candidates[0].content.parts &&
          data.candidates[0].content.parts[0] &&
          data.candidates[0].content.parts[0].text) ||
        ""
      );
    }

    // OpenAI-compatible / Anthropic-proxy / custom JSON endpoint
    const headers = { "Content-Type": "application/json" };
    if (aiSettings.cloudApiKey) {
      if (provider === "anthropic" && parsedCloudUrl && isAllowedHost(parsedCloudUrl.hostname, "anthropic.com")) {
        headers["x-api-key"] = aiSettings.cloudApiKey;
        headers["anthropic-version"] = "2023-06-01";
      } else {
        headers.Authorization = "Bearer " + aiSettings.cloudApiKey;
      }
    }

    const response = await fetch(parsedCloudUrl.toString(), {
      method: "POST",
      redirect: "error",
      headers: headers,
      body: JSON.stringify({
        model: aiSettings.cloudModel,
        messages: messages,
        max_tokens: 1400
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error("Cloud API error (" + response.status + "): " + errText);
    }

    const data = await response.json();
    return (
      (data.choices &&
        data.choices[0] &&
        data.choices[0].message &&
        data.choices[0].message.content) ||
      (data.content && data.content[0] && data.content[0].text) ||
      data.reply ||
      data.content ||
      ""
    );
  }

  const apiConnections = {
    DEFAULT_CONFIG: DEFAULT_API_CONFIG,
    getConfig: getApiConfig,
    saveRuntimeOverrides: saveRuntimeOverrides,
    clearRuntimeOverrides: clearRuntimeOverrides,

    /**
     * Dispatch completion using SEPARATE settings for "chat" vs "studio".
     */
    async sendChatCompletion(payload) {
      const config = getApiConfig();
      const targetApp = payload.workspaceMode === "studio" ? "studio" : "chat";
      const aiSettings = targetApp === "studio" ? config.studioAI : config.chatAI;

      if (aiSettings.mode === "mock") {
        return { usedLiveApi: false, mode: "mock", content: null };
      }

      const fullMessages = [{ role: "system", content: aiSettings.systemPrompt }].concat(
        (payload.messages || []).map(function (m) {
          return { role: m.role, content: m.content };
        })
      );

      if (aiSettings.mode === "ollama") {
        const text = await sendToOllama(aiSettings, fullMessages);
        return { usedLiveApi: true, mode: "ollama", content: text };
      }

      const cloudText = await sendToCloud(aiSettings, fullMessages);
      return { usedLiveApi: true, mode: "cloud", content: cloudText };
    },

    async loginWithEmailLive(email, password) {
      const config = getApiConfig();
      return requestBackend(config.database.endpoints.login, {
        method: "POST",
        body: JSON.stringify({ email: email, password: password })
      });
    },

    async registerWithEmailLive(profile) {
      const config = getApiConfig();
      return requestBackend(config.database.endpoints.register, {
        method: "POST",
        body: JSON.stringify(profile)
      });
    },

    buildOAuthAuthorizeUrl(providerName, stateToken) {
      const config = getApiConfig();
      const provider = config.oauth[providerName];
      if (!provider) {
        throw new Error("Unknown OAuth provider: " + providerName);
      }
      const params = new URLSearchParams({
        client_id: provider.clientId,
        redirect_uri: config.oauth.redirectUri,
        response_type: "code",
        scope: provider.scope,
        state: stateToken || "prism_oauth_state"
      });
      return provider.authUrl + "?" + params.toString();
    },

    async syncWorkspaceRecord(resourceKey, payload) {
      const config = getApiConfig();
      if (config.modes.database !== "live") {
        return { synced: false, mode: "mock" };
      }
      const endpoint = config.database.endpoints[resourceKey];
      if (!endpoint) {
        throw new Error("Unknown database resource key: " + resourceKey);
      }
      return requestBackend(endpoint, {
        method: "POST",
        body: JSON.stringify(payload)
      });
    },

    async compileTectonicLive(texSource) {
      const config = getApiConfig();
      if (config.modes.tectonicPdf !== "live") {
        return { compiled: false, mode: "mock" };
      }
      const response = await fetch(config.tectonicPdf.compileUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: texSource })
      });
      if (!response.ok) {
        throw new Error("Tectonic PDF compiler failed (" + response.status + ")");
      }
      return response.blob();
    }
  };

  PrismAI.api = apiConnections;
})(window);

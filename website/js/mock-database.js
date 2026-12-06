/**
 * ============================================================================
 * PRISM AI — TEMPORARY MOCK DATABASE (FAKE USERS, OAUTH ACCOUNTS & SEED DATA)
 * ============================================================================
 *
 * Used while your real backend database is not connected yet.
 * Replace calls here with your API endpoints in js/api-connections.js once
 * database mode is switched to "live".
 */

(function (global) {
  "use strict";

  const PrismAI = (global.PrismAI = global.PrismAI || {});

  const STORAGE_KEYS = {
    USERS: "prism_ai_mock_users_v1",
    SESSION: "prism_ai_mock_session_v1",
    WORKSPACE_PREFIX: "prism_ai_workspace_v1_"
  };

  /**
   * Pre-seeded fake email/password accounts for instant testing.
   */
  const SEED_USERS = [
    {
      id: "usr_demo_01",
      name: "Alex Mercer",
      email: "demo@prismai.app",
      password: "Password123!",
      provider: "email",
      role: "Researcher",
      plan: "Chat + Studio",
      initials: "AM"
    },
    {
      id: "usr_maya_02",
      name: "Maya Lin",
      email: "maya.lin@university.edu",
      password: "Research#42",
      provider: "email",
      role: "Graduate Fellow",
      plan: "Chat + Studio",
      initials: "ML"
    }
  ];

  /**
   * Simulated OAuth accounts for Google, Microsoft, and GitHub login/register.
   */
  const SEED_OAUTH_ACCOUNTS = {
    google: [
      {
        id: "oauth_google_01",
        name: "Elena Rostova",
        email: "elena.rostova@gmail.com",
        provider: "google",
        role: "Principal Investigator",
        plan: "Google Workspace",
        initials: "ER"
      },
      {
        id: "oauth_google_02",
        name: "Jordan Alvarez",
        email: "j.alvarez.research@gmail.com",
        provider: "google",
        role: "Academic Writer",
        plan: "Google Account",
        initials: "JA"
      }
    ],
    microsoft: [
      {
        id: "oauth_ms_01",
        name: "Jordan Taylor",
        email: "jtaylor@contoso-university.edu",
        provider: "microsoft",
        role: "Faculty Researcher",
        plan: "Microsoft 365",
        initials: "JT"
      },
      {
        id: "oauth_ms_02",
        name: "Samira Patel",
        email: "samira.patel@outlook.com",
        provider: "microsoft",
        role: "Graduate Candidate",
        plan: "Microsoft Account",
        initials: "SP"
      }
    ],
    github: [
      {
        id: "oauth_gh_01",
        name: "Devon Park",
        email: "devon@users.noreply.github.com",
        provider: "github",
        role: "Systems & LaTeX Author",
        plan: "GitHub Developer",
        initials: "DP"
      }
    ]
  };

  function createSeedWorkspace(user) {
    const authorName = (user && user.name) || "Prism Researcher";

    return {
      activeMode: "chat", // "chat" | "studio"
      activeProjectId: "proj_optics",
      activeConversationId: "conv_welcome_1",
      activeModel: "prism-research-1",
      projects: [
        {
          id: "proj_optics",
          name: "Literature Synthesis",
          tag: "RESEARCH"
        },
        {
          id: "proj_thesis",
          name: "Manuscript Draft",
          tag: "WRITING"
        },
        {
          id: "proj_notes",
          name: "Reading Notes",
          tag: "ORGANIZE"
        }
      ],
      conversations: [
        {
          id: "conv_welcome_1",
          projectId: "proj_optics",
          title: "Structuring a Literature Review in Markdown & LaTeX",
          updatedAt: "Today, 09:45",
          messages: [
            {
              id: "msg_1",
              role: "user",
              timestamp: "09:42",
              content:
                "Outline a clean workflow to move from raw research questions in Prism Chat to a formatted LaTeX paper in Prism Studio."
            },
            {
              id: "msg_2",
              role: "assistant",
              timestamp: "09:42",
              content:
                "Here is a structured three-stage **Research -> Organize -> Write** workflow tailored for Prism AI:\n\n" +
                "### 1. Research in Prism Chat\n" +
                "- Frame your core hypothesis and collect key counterarguments.\n" +
                "- Capture structured findings directly into your **Markdown Notes** panel.\n\n" +
                "### 2. Organize Evidence & Citations\n" +
                "- Group claims by theme (`#methodology`, `#limitations`, `#results`).\n" +
                "- Record BibTeX keys early so citations remain traceable.\n\n" +
                "### 3. Draft in Prism Studio\n" +
                "- Click **Send to Studio** on any assistant draft to move prose straight into your `.tex` manuscript.\n\n" +
                "```latex\n\\section{Introduction}\nWe investigate how structured AI-assisted synthesis accelerates from initial inquiry to peer-ready manuscripts \\cite{prism2026}.\n```"
            }
          ]
        },
        {
          id: "conv_methods_2",
          projectId: "proj_thesis",
          title: "Methodology Section Critique & Equations",
          updatedAt: "Yesterday",
          messages: [
            {
              id: "msg_3",
              role: "user",
              timestamp: "Yesterday",
              content: "Summarize the key criteria reviewers look for in a quantitative methodology section."
            },
            {
              id: "msg_4",
              role: "assistant",
              timestamp: "Yesterday",
              content:
                "Reviewers typically evaluate four concrete pillars in a quantitative methodology:\n\n" +
                "1. **Reproducibility** — Exact hyperparameters, dataset splits, and preprocessing steps.\n" +
                "2. **Baseline Fairness** — Identical evaluation budgets across compared systems.\n" +
                "3. **Statistical Rigor** — Confidence intervals, variance across seeds, and clear ablation controls.\n" +
                "4. **Failure Analysis** — Transparent edge cases where the proposed formulation underperforms."
            }
          ]
        }
      ],
      notesByProject: {
        proj_optics:
          "# Literature Synthesis Notes\n\n" +
          "## Core Questions\n" +
          "- How do researchers bridge messy exploratory notes and formal LaTeX drafts?\n" +
          "- Which citation checkpoints reduce hallucinated references?\n\n" +
          "## Action Items\n" +
          "- [x] Create project structure in Prism Chat\n" +
          "- [ ] Export finalized introduction into Prism Studio\n",
        proj_thesis:
          "# Manuscript Draft Notes\n\n" +
          "- Keep figures crisp with vector SVG/PDF assets.\n" +
          "- Verify all `\\cite{...}` keys in the References tab before exporting.\n",
        proj_notes:
          "# Quick Reading Scratchpad\n\n" +
          "Capture quotes, page numbers, and markdown summaries here.\n"
      },
      studioDocument: {
        title: "From First Question to Final Draft: Unified Research Workflows",
        author: authorName,
        abstract:
          "Modern scholarly and technical writing spans two disconnected environments: exploratory conversational synthesis and formal typeset composition. We present Prism AI, a unified dark-surface workspace combining conversational research threads, structured Markdown notes, and a live LaTeX authoring studio.",
        latexBody:
          "\\section{Introduction}\n" +
          "Research begins with open-ended questions, fragmented notes, and iterative synthesis across primary sources. Yet the transition from exploratory notes to publication-grade typesetting remains unnecessarily manual \\cite{prism2026}.\n\n" +
          "\\section{System Architecture}\n" +
          "Prism AI separates cognition into two complementary surfaces: \\textbf{Prism Chat} for projects, conversations, and Markdown notes, and \\textbf{Prism Studio} for structured LaTeX composition and PDF workflows \\cite{knuth1984}.\n\n" +
          "\\begin{equation}\n" +
          "\\mathcal{W}_{\\text{draft}} = \\Phi_{\\text{studio}}\\big(\\text{Notes} \\oplus \\text{Citations}\\big)\n" +
          "\\end{equation}\n\n" +
          "\\section{Conclusion}\n" +
          "By keeping citations, drafts, and conversational reasoning in one workspace, authors move seamlessly from the first question to the final draft.",
        references: [
          {
            id: "ref_1",
            key: "prism2026",
            authors: "Mercer, A. & Lin, M.",
            year: "2026",
            title: "Unified Conversational Research and Typesetting Interfaces",
            venue: "Journal of Computational Writing"
          },
          {
            id: "ref_2",
            key: "knuth1984",
            authors: "Knuth, D. E.",
            year: "1984",
            title: "The TeXbook",
            venue: "Addison-Wesley Professional"
          }
        ]
      }
    };
  }

  function safeParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (_err) {
      return fallback;
    }
  }

  function getUsers() {
    const stored = safeParse(global.localStorage && global.localStorage.getItem(STORAGE_KEYS.USERS), null);
    if (Array.isArray(stored) && stored.length > 0) {
      return stored;
    }
    saveUsers(SEED_USERS);
    return SEED_USERS.slice();
  }

  function saveUsers(users) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
      }
    } catch (_err) {
      // Ignore storage quota / private mode failures
    }
  }

  function getSession() {
    return safeParse(global.localStorage && global.localStorage.getItem(STORAGE_KEYS.SESSION), null);
  }

  function saveSession(user) {
    try {
      if (global.localStorage) {
        if (user) {
          global.localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(user));
        } else {
          global.localStorage.removeItem(STORAGE_KEYS.SESSION);
        }
      }
    } catch (_err) {
      // Ignore
    }
  }

  function loadWorkspace(user) {
    const key = STORAGE_KEYS.WORKSPACE_PREFIX + ((user && user.id) || "guest");
    const existing = safeParse(global.localStorage && global.localStorage.getItem(key), null);
    if (existing && Array.isArray(existing.conversations)) {
      return existing;
    }
    const fresh = createSeedWorkspace(user);
    saveWorkspace(user, fresh);
    return fresh;
  }

  function saveWorkspace(user, workspaceData) {
    const key = STORAGE_KEYS.WORKSPACE_PREFIX + ((user && user.id) || "guest");
    try {
      if (global.localStorage) {
        global.localStorage.setItem(key, JSON.stringify(workspaceData));
      }
    } catch (_err) {
      // Ignore
    }
  }

  PrismAI.mockDb = {
    SEED_USERS: SEED_USERS,
    SEED_OAUTH_ACCOUNTS: SEED_OAUTH_ACCOUNTS,
    getUsers: getUsers,
    saveUsers: saveUsers,
    getSession: getSession,
    saveSession: saveSession,
    loadWorkspace: loadWorkspace,
    saveWorkspace: saveWorkspace,
    createSeedWorkspace: createSeedWorkspace
  };
})(window);

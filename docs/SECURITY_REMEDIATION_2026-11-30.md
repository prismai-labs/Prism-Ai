# PRISM AI browser security remediation record

**Date:** November 30, 2026  
**Repository:** `prismai-labs/Prism-Ai`  
**Base commit:** `9626393ba2a5945bac531ecea1ff5bbd74d184de`  
**Target:** Public static browser workspace only

## Scope

This change set hardens the public browser companion. It does not audit or certify the packaged Windows applications. The public repository does not contain the complete Prism Chat or Prism Studio source, packaged runtime, provider configuration, or installer build pipeline.

## Findings addressed

| Audit item | Remediation state | Evidence in this change set |
|---|---|---|
| F-01 Clear all data retains AI settings | Already fixed on base `Main` by PR #57 | The clear handler removes both storage keys, aborts active AI work, resets model/configuration state, and verifies the blank project can be saved. |
| F-02 Conversation count exceeds import validator | Already fixed on base `Main` by PR #57 | Chat and sample conversation creation enforce the same 300-message limit used by project validation. |
| F-03 Remote Ollama endpoint trust | Hardened further here | Remote HTTP is rejected; remote HTTPS requires host-specific consent; saved remote endpoints are disabled on startup and require manual reconnection; UI and privacy copy distinguish local and remote inference. |
| F-04 Generation and stream resource limits | Hardened further here | The existing 2,048-token output cap remains. Recent history is capped at 48,000 characters; NDJSON records and buffers are bounded; stream readers are cancelled and released. |
| F-05 False save-success message | Already fixed on base `Main` by PR #57 | Project create/rename only close and report success after `save()` succeeds. |
| F-06 Browser CSP and headers | Partially addressed | A restrictive CSP and Referrer-Policy meta element are applied to all three browser entry pages. Response headers still require verification at the hosting layer. |
| P3 Persistence recovery | Addressed here | Unreadable saved data is preserved as a raw backup when readable, automatic writes are blocked, and Settings offers backup download or explicit replacement. |

## Additional repository control

The `Main` branch now requires one approving pull-request review, the `Repository and release-readiness checks` status check from GitHub Actions, and conversation resolution. Stale approvals are dismissed. Deletion and force pushes remain blocked. Administrator enforcement is off so an authorized repository administrator retains an emergency recovery path.

## Verification performed

- `node --check demo.js` passed.
- The Node VM runtime test passed for saved-remote startup, explicit remote consent, consent denial, and remote HTTP rejection.
- Python unit tests passed: 12 tests.
- The updated GitHub Actions workflow YAML parsed successfully.
- The CSP contract was checked on `index.html`, `demo/index.html`, and `docs/index.html`.

The full GitHub Actions CI and CodeQL checks for this remediation branch must still complete before merge. The Node VM test is not a substitute for a real browser/device test with a controlled Ollama server.

## Remaining limitations

- GitHub Pages repository files cannot set arbitrary HTTP response headers. The CSP meta policy cannot enforce `frame-ancestors`. HSTS, `X-Content-Type-Options`, and `Permissions-Policy` remain dependent on hosting-layer support and were not verified here.
- The browser companion sends requests directly to the selected Ollama server. Client-side token, context, timeout, and stream limits are not server-side quotas or authentication.
- The browser workspace stores project data in browser localStorage. It does not provide application-level encryption or multi-user account isolation.
- The complete Windows applications, packaged dependencies, local FastAPI/Uvicorn services, authentication, cloud-provider calls, installer signature, and release provenance remain outside this repository's verified scope.
- No product-wide security sign-off should be inferred from these browser-only changes.

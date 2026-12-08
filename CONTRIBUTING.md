# Contributing to Prism AI

Thanks for your interest in improving Prism AI.

Useful contributions include documentation fixes, reproducible bug
reports, setup feedback, browser-preview improvements, and focused
code changes.

## Understand the project first

Read the [README](README.md) before starting.

Prism AI includes two Windows applications:

- Prism Chat for research and Markdown workflows.
- Prism Studio for AI-assisted LaTeX writing.

The main product website is served from root `index.html`. The interactive browser preview is `browser-demo.html` and reuses root `demo.js`, `demo.css`, `demo-tour.js`, `demo-tour.css`, and shared `assets/`. The Chat + Studio browser preview is served by root `login.html` and `workspace.html`, with shared styles in `css/` and scripts in `js/`. The `docs/` folder contains user documentation and currently retains a matching copy of that alternate entry page. Changes to the browser preview do not change the Windows applications.

## Choose a contribution

### Documentation and setup feedback

You can help by:

- Fixing unclear or incorrect instructions.
- Reporting broken links.
- Identifying missing installation steps.
- Documenting errors you encountered and how you resolved them.

Check instructions against the actual application where possible.
Do not present a planned feature or an untested step as working.

### Bug reports

Check [existing issues](https://github.com/prismai-labs/Prism-Ai/issues)
before opening a new report.

Use the bug-report form when available. Include:

- The affected component: installer, Prism Chat, Prism Studio,
  browser preview, or documentation.
- The application version, if applicable.
- Steps to reproduce the problem.
- Expected behavior.
- Actual behavior.
- Relevant error messages.
- What you have already tried.

Never post API keys, credentials, private conversations, private
research, or personal information.

For security vulnerabilities, follow [SECURITY.md](SECURITY.md)
rather than opening a public issue.

### Feature suggestions

Use the feature-request form when available.

Explain:

- The task you are trying to complete.
- What currently prevents or complicates that task.
- Your proposed improvement.
- Any workaround you currently use.

Describe the problem before proposing a large implementation.

### Browser-preview changes

The public GitHub Pages site is a single root-level project:

- `index.html` is the marketing and product homepage.
- `browser-demo.html` is the interactive Chat/Perspectives/Projects browser demo.
- `demo.js`, `demo.css`, `demo-tour.js`, and `demo-tour.css` are the shared interactive-demo assets.
- `login.html` and `workspace.html` are the separate Chat + Studio browser preview, with shared modules in `js/` and styles in `css/`.
- `docs/index.html` is a retained documentation-path entry that reuses the same root interactive-demo assets; it is not a separate app bundle.

For interactive-demo behavior, change the root `demo.js` or `demo.css`. If the demo's HTML shell changes, check both `browser-demo.html` and `docs/index.html`, and keep their shared script/style references valid. For the Chat + Studio preview, update the root HTML routes and their corresponding shared `js/` and `css/` modules. Read [`docs/PROJECT_STRUCTURE.md`](docs/PROJECT_STRUCTURE.md) before moving or duplicating files.

Keep the previews clearly distinguished from the live Windows applications. Do not imply that mock sign-in, fixed example responses, or browser-local storage are production accounts, cloud synchronization, or live AI output.

### Windows-application changes

The complete Windows application source is not stored in this repository's static browser-preview code. Check the [published releases](https://github.com/prismai-labs/Prism-Ai/releases) for the downloadable build and any version-specific source package; available assets can differ by release. Editing this browser preview does not modify the installed applications.

Before starting a Windows-app code change, open an issue to confirm:

- Which source version to use.
- How to build and run the affected application.
- Where the change should be submitted for review.
- Which tests are required.

This guide does not yet provide a complete Windows-app
build-and-submit workflow. Do not assume that editing the static
browser preview updates either Windows application.

## Keep changes focused

1. Check existing issues and pull requests.
2. Make one small, clear change at a time.
3. Avoid unrelated renaming, file moves, and rewrites.
4. Update documentation when setup or behavior changes.
5. Explain what you changed and why.
6. State what you actually tested and what remains untested.

Discuss substantial changes in an issue before investing time in
implementation.

## Testing

### Documentation

Check that:

- Links point to the intended destinations.
- File paths and download names are correct.
- Instructions distinguish verified behavior from untested steps.
- Screenshots and examples do not expose private information.

Reading instructions is not the same as successfully following them.
State whether you tested them in the application.

### Browser preview

Open `browser-demo.html` in a browser and check the behavior you changed.

Include the browser you used and the checks you performed.

### Windows applications

Consult [TESTING.md](guides/TESTING.md).

If the instructions are missing or insufficient for your proposed
change, ask for clarification in the issue before proceeding.

Record only checks you actually performed. Do not claim that a
feature works merely because it appears in the README or release notes.

### Repository checks

This repository includes a browser-demo JavaScript syntax check, a local-reference checker, and unit tests for that checker. From the repository root, run:

```powershell
node --check demo.js
python -m unittest discover -s tests -v
python scripts/check_repo.py
```

The checker validates relative Markdown links and local HTML/CSS asset references. It does not test external website availability, browser behavior, or Windows application functionality.

## Submitting a pull request

A pull request proposes a change for review.

For changes made in this repository, include:

- A short explanation of the problem.
- A summary of your changes.
- A link to the related issue, if any.
- The checks you performed and their results.
- Any known limitations or untested behavior.

For Windows-app changes, confirm the submission process in an issue
first, as described above.

## License

Review [LICENSE](LICENSE) before contributing.


## Development environment

The public repository contains the browser preview, documentation, repository tooling, and project records. The complete source for the packaged Windows applications is not currently included in this static-preview repository. Changes to the browser preview do not change the installed Windows applications.

For repository work, use:

- Git.
- Node.js 24 or a compatible Node.js release for the browser-preview syntax check.
- Python 3.12 or newer for repository tests and validation.
- Ruby for the YAML syntax check used by CI.

Clone the repository and enter its directory:

```powershell
git clone https://github.com/prismai-labs/Prism-Ai.git
Set-Location Prism-Ai
```

Run the same checks used by CI:

```powershell
node --check demo.js
python -m unittest discover -s tests -v
python scripts/check_repo.py
python scripts/check_release_readiness.py
```

The checks validate the public repository. They do not establish that the packaged Windows applications, live AI providers, or every desktop workflow work correctly.

## Release checklist

GitHub releases are immutable after publication: their tag and asset list cannot change. Prepare everything before publishing.

1. Update `release-manifest.json`, `SHA256SUMS`, `scripts/install.ps1`, the README, `docs/installation.md`, the browser demo, and `CHANGELOG.md` with the new version and digest.
2. Run the full local checks above and confirm the release-sync tests pass.
3. Create a draft release and attach the installer, `SHA256SUMS`, and (optionally) `release-manifest.json`.
4. Confirm the installer's SHA-256 matches `SHA256SUMS` and the manifest.
5. Publish the release, then verify the tag, asset list, and download links.
6. Never move or rewrite a published tag. Ship corrections as a new release.

## Maintainer response target

The maintainer commits to acknowledge actionable public issues and private security reports within 24 hours of receipt. This is an acknowledgement commitment, not a guarantee of diagnosis, a workaround, a fix, or a release within that period. See the [support policy](docs/support.md) for scope and reporting channels.

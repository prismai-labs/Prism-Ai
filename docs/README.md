# Prism AI handbook

**Guides for the Windows research and writing workspace.** Start with a first session, then use the task guides for setup, research or LaTeX writing. [Release notes](releases/README.md) describe version-specific downloads.

[First session](first-session.md) · [Install](installation.md) · [FAQ](faq.md) · [Product overview](../README.md)

## Get started

| Task | Guide |
| --- | --- |
| Install and troubleshoot Windows | [Installation](installation.md) |
| Try the browser workspace | [Browser demo](browser-demo.md) |
| Configure local inference | [Ollama](local-models.md) · [Verification notes](ollama-verification.md) |
| Resolve a question before installing | [FAQ](faq.md) |

## Work in Prism

| Task | Guide |
| --- | --- |
| Organize sources and Markdown | [Research workflow](research-workflow.md) |
| Draft papers and presentations | [LaTeX workflow](latex-workflow.md) |
| Understand release differences | [Release index](releases/README.md) |
| Find visual records | [Screenshot index](screenshots/README.md) |

## Project and community

[Project structure](PROJECT_STRUCTURE.md) · [Roadmap](../project/ROADMAP.md) · [Contributing](../CONTRIBUTING.md) · [Support](support.md) · [Discussions](https://github.com/prismai-labs/Prism-Ai/discussions)

## Repository maintenance

Run the repository checks from the project root. Node.js is needed for the browser-demo syntax check; Python 3.12 or newer is used for the repository tests:

```powershell
node --check demo.js
python -m unittest discover -s tests -v
python scripts/check_repo.py
python scripts/check_public_quotes.py
```

See [project structure](PROJECT_STRUCTURE.md) for file ownership and safe editing guidance.

## Documentation accuracy

Prism AI is an early-stage project. Guides should distinguish tested behavior from planned work, examples, and limitations. Distinguish browser sample mode from a verified local Ollama connection. Do not present an Ollama model or hardware configuration as tested with the released Windows applications unless it has been verified there.


## Community, support, and release history

- [Support policy and 24-hour acknowledgement target](support.md)
- [Good first issues](good-first-issues.md)
- [Show HN launch draft and benchmark checklist](SHOW_HN_DRAFT.md)
- [Discord notification setup](discord-notifications.md)
- [Historical v1.0.0 release notes](releases/v1.0.0.md)

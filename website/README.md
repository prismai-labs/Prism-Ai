# Prism AI Website

A static HTML, CSS, and JavaScript website for the Prism AI research and writing workspace.

## Run locally

No package installation or build step is required. Serve this folder with any static web server, then open the local URL. For example, with Python installed:

```bash
python -m http.server 8000
```

Open `http://localhost:8000`. Opening the HTML files directly may work, but a local HTTP server is more reliable for browser APIs and navigation.

## Pages

- `index.html` - landing page
- `login.html` - demo sign-in page
- `workspace.html` - demo workspace

## Deployment

This is a static site. Connect the repository to a static hosting provider such as Vercel or GitHub Pages. The repository root is the site root; no framework build command or dependency installation is required.

## Demo and security limitations

The included `mock-database.js` and authentication flow are demo implementations that store state in the browser (including `localStorage`). They are not production authentication, do not provide secure multi-user data isolation, and should not be used to protect real accounts or sensitive research. Replace them with a properly secured server-side authentication and database service before inviting real users.

The API connection UI is client-side. Never place provider secrets in tracked source files or browser-delivered JavaScript. Use a server-side proxy and environment variables for real integrations.

## Source

Files are preserved from the supplied `Prism AI.zip` archive.

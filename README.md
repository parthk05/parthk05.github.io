# Parth Kumar: portfolio

Personal portfolio site of Parth Kumar, a full-stack software engineer building AI products.

**Live site: <https://parthk05.github.io/>**

Plain HTML, CSS and JavaScript, with no framework and no dependencies to install.

## Run it locally

You need [Git](https://git-scm.com/) and [Python 3](https://www.python.org/).

```bash
git clone https://github.com/parthk05/parthk05.github.io.git
cd parthk05.github.io
python -m http.server 8000
```

Then open <http://localhost:8000>. On macOS or Linux, use `python3` if `python` is not found.

Use the local server rather than double-clicking `index.html`: `404.html` expects to be served from `/`.

## Check before pushing

With [Node.js](https://nodejs.org/) 20.12 or later:

```bash
node .github/scripts/build.mjs
node .github/scripts/check.mjs
```

The first command copies the public files to `_site/`. The second checks links, ids, image alt text and script syntax, and that no phone number or private file slipped in.

## Deployment

Every push to `main` runs the same checks and then deploys to GitHub Pages (`.github/workflows/site.yml`). A failed check stops the deploy.

## Layout

| Path | What it holds |
|---|---|
| `index.html` | The whole page |
| `styles.css` | All styling |
| `script.js` | Card constellations, scroll reveal and layer filter |
| `404.html` | Not-found page |
| `assets/` | Fonts, sky graphics and photo |

A new top-level public file must also be added to the list in `.github/scripts/build.mjs`.

<p align="center">
  <img src="logo.svg" width="96" height="96" alt="jason logo" />
</p>

<h1 align="center">jason</h1>

<p align="center"><b>JSON, no nonsense.</b><br/>A small, static, neo-brutalist JSON viewer &amp; toolbox.</p>

---

## Features

| Tab         | What it does |
| ----------- | ------------ |
| **Edit**    | CodeMirror 6 editor with JSON support: brackets and quotes close themselves, smart indentation, code folding, bracket matching, search (`Ctrl/Cmd+F`), and live error highlighting. **Format** (2 spaces, 4 spaces or tabs), **Minify**, **Sort keys** (recursive), open/save files, copy to the clipboard, and a collapsible **tree view**. |
| **Schema**  | Builds the schema from your data. Arrays of objects are merged, so you see every field, its type(s), how often it appears (required vs. optional %), detected string formats (`date-time`, `email`, `uri`, `uuid`, …), number ranges, array lengths and example values. Exports **JSON Schema (draft 2020-12)** or **TypeScript** interfaces. |
| **Compare** | A structural diff that understands keys. Key order never matters. You pick how arrays are matched:<br/>• **Smart**: objects are paired by an identity key (`id`, `_id`, `uuid`, `key`, … found automatically, or one you type in), and arrays of primitives are compared as sets<br/>• **Unordered**: array order is ignored completely<br/>• **By index**: items are compared by position<br/>Each difference shows as added, removed, changed or type-changed, with its exact path (for example `$.owners[id="u2"].active`). You can also ignore letter case in strings. |

Keyboard shortcuts in the editor: `Ctrl/Cmd+Shift+F` formats and `Ctrl/Cmd+Shift+M` minifies.

Your work is saved in `localStorage`, so it is still there after a reload. Nothing leaves your browser.

## Stack

- [React](https://react.dev) + [Vite](https://vite.dev)
- [CodeMirror 6](https://codemirror.net) (`@codemirror/lang-json`, `@codemirror/lint`)
- Space Grotesk and JetBrains Mono, bundled with `@fontsource` (the page makes no third-party requests)

## Develop

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # outputs to dist/
npm run preview   # serves the production build
```

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds the site and publishes it on every push to `main`. You can also run it by hand from the Actions tab.

1. Push this repo to GitHub.
2. Go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
3. Push to `main`. The site will appear at `https://<user>.github.io/<repo>/`.

Vite is set up with `base: './'`, so the build works under any repo name with no extra configuration.

## Project layout

```
src/
  App.jsx                 header, tabs (synced to the URL hash), toasts
  components/
    Editor.jsx            CodeMirror wrapper
    editorTheme.js        brutalist editor theme and syntax colours
    EditTab.jsx           format / minify / sort / tree
    SchemaTab.jsx         field table and JSON Schema / TS export
    CompareTab.jsx        two editors and the diff list
    Tree.jsx              lazy, collapsible tree view
  lib/
    json.js               parsing, formatting, paths, stats
    schema.js             shape inference, JSON Schema and TS generators
    diff.js               key-aware structural diff
public/favicon.svg        the logo
```

## Disclaimer

This project was made by [Claude](https://claude.ai), an AI model by Anthropic. That includes the code, styling, logo and this README. Review it before you rely on it.

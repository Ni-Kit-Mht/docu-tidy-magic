# Docu-Tidy-Magic

[![GitHub Pages](https://img.shields.io/badge/GitHub-Pages-blue?logo=github)](https://ni-kit-mht.github.io/docu-tidy-magic)

**Docu-Tidy-Magic** lets users upload photos of documents and automatically applies **perspective correction**, converting them into clean **A4** or **4x6 inch** outputs. Perfect for scanning notes, receipts, or papers.

---

## 🚀 Features

- Upload multiple photos.
- Automatic perspective correction.
- Crop & resize to **A4** or **4x6 inch**.
- Instant preview before saving.
- Works fully in-browser.
- Easy deployment with GitHub Pages.

---

## 📂 Project Structure

<div style="display:inline-block; border:1px solid #d0d7de; border-radius:8px; overflow:hidden; margin:16px 0; font-family:ui-monospace, Menlo, monospace; background:#fff;">
  <div style="background:#f6f8fa; padding:8px 14px; font-size:13px; font-weight:500; color:#444; border-bottom:1px solid #e2e5e9; white-space:nowrap;">
    package.json
  </div>
  <pre><code>{
  "name": "vite_react_shadcn_ts",
  "homepage": "https://ni-kit-mht.github.io/docu-tidy-magic",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "build:dev": "vite build --mode development",
    "lint": "eslint .",
    "preview": "vite preview",
    "predeploy": "npm run build",
    "deploy": "gh-pages -d dist"
  },
  "dependencies": {},
  "devDependencies": {}
}</code></pre>
</div>

<div style="display:inline-block; border:1px solid #d0d7de; border-radius:8px; overflow:hidden; margin:16px 0; font-family:ui-monospace, Menlo, monospace; background:#fff;">
  <div style="background:#f6f8fa; padding:8px 14px; font-size:13px; font-weight:500; color:#444; border-bottom:1px solid #e2e5e9; white-space:nowrap;">
    App.tsx
  </div>
  <pre><code>import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

const App = () =&gt; (
  &lt;Toaster /&gt;
  &lt;Sonner /&gt;
  &lt;BrowserRouter&gt;
    &lt;Routes&gt;
      &lt;Route path="/" element={&lt;Index /&gt;} /&gt;
      &lt;Route path="/docu-tidy-magic/" element={&lt;Index /&gt;} /&gt;
      &lt;Route path="/docu-tidy-magic" element={&lt;Index /&gt;} /&gt;
      {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
      &lt;Route path="*" element={&lt;NotFound /&gt;} /&gt;
    &lt;/Routes&gt;
  &lt;/BrowserRouter&gt;
);

export default App;</code></pre>
</div>

<div style="display:inline-block; border:1px solid #d0d7de; border-radius:8px; overflow:hidden; margin:16px 0; font-family:ui-monospace, Menlo, monospace; background:#fff;">
  <div style="background:#f6f8fa; padding:8px 14px; font-size:13px; font-weight:500; color:#444; border-bottom:1px solid #e2e5e9; white-space:nowrap;">
    vite.config.ts
  </div>
  <pre><code>import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

export default defineConfig(({ mode }) =&gt; ({
  server: {
    host: "::",
    port: 8080,
  },

  // ⭐ ADD THIS LINE for GitHub Pages
  base: "/docu-tidy-magic/",

  plugins: [react(), mode === "development" &amp;&amp; componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));</code></pre>
</div>

---

## 💻 Setup & Run Locally

```bash
git clone https://github.com/ni-kit-mht/docu-tidy-magic.git
cd docu-tidy-magic
npm install
npm run dev
```

Open your browser at: [http://localhost:8080](http://localhost:8080)

---

## 📦 Build & Deploy
```bash
npm run build
npm run deploy
```

## 🎨 Usage

1. Click **“+”** to add photos.
2. Automatic perspective correction is applied.
3. Choose **A4** or **4x6 inch** output.
4. Preview & save the corrected document.

---

## 🔧 Tech Stack

- Vite
- React
- shadcn/ui
- Sonner
- gh-pages

---

## 📄 License

MIT License © Dharmanarayan Mehta

---

## 🔗 Demo

[Live Demo on GitHub Pages](https://ni-kit-mht.github.io/docu-tidy-magic)

<p align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="112" alt="Foundation icon">
</p>

<h1 align="center">Foundation Bible Study</h1>

<p align="center">
  <b>An offline Bible study app for a clean conscience.</b><br>
  No accounts. No ads. No tracking. No subscriptions. Just the texts.
</p>

<p align="center">
  Tauri · React · SQLite &nbsp;|&nbsp; Desktop &nbsp;|&nbsp; MIT
</p>

<p align="center"><img src="docs/screenshots/study.png" alt="KJV and Berean Standard Bible side by side, with a verse commentary below and a notes panel on the right"></p>

---

## Why it exists

Legacy Bible software is aging, and the modern replacements want
account info for their databases, a connection, or a credit card — to market resource packs or sell your data to agencies.
Foundation is the opposite: a personal study app that runs entirely on your
machine and only ships texts that are public domain or explicitly license-checked.

| The problem | What Foundation does |
|---|---|
| Study tools that need sign-in and phone home | Fully offline. Zero telemetry. The only network call is an optional download from a fixed, license-checked list. |
| Great old resources locked behind paid bundles | A built-in Library of public-domain Bibles, commentaries, and classics — free, forever. |
| Notes scattered across apps and paper | Markdown notes anchored to a verse, chapter, book, or section — shown across every translation. |
| Comparing translations means juggling windows | Up to 4 translations side by side, scroll-synced. |

## What you can do

- 📖 **Read in parallel** — up to four translations in synced columns.
- 🌐 **Grow your library** — ASV, Young's Literal, Geneva 1599, Douay-Rheims, JPS 1917 and more; Bullinger's *Companion Bible* notes, Josephus, the Church Fathers, and others install with no network at all.
- 🔤 **Go to the original words** — optional Strong's tagging for the KJV with a docked concordance.
- ✍️ **Take real notes** — Markdown, anchored to Scripture, with highlighters and cross-links between verses and sections.
- 🔍 **Search everything** — fast full-text search across translations and notes.
- 📥 **Bring your own texts** — import TXT, Markdown, JSON, CSV, XML, or EPUB.
- 🎨 **Make it yours** — six themes and a choice of reading fonts.

<p align="center"><img src="docs/screenshots/library.png" width="800" alt="The Library: Bibles, commentaries, Church Fathers, Rabbinic and Reformation works, all public domain"></p>

Ships with the **King James Version** and **Bible in Basic English**.

## Get started

Foundation builds from source. You need three things: **Node.js**, **Rust**, and your platform's native build tools. A one-time setup takes about 15–30 minutes, mostly downloads.

### 1. Install the prerequisites

<details>
<summary><b>Windows</b></summary>

1. **Microsoft C++ Build Tools** — download from [visualstudio.microsoft.com/visual-cpp-build-tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/). In the installer, tick **"Desktop development with C++"** and install.
2. **WebView2** — already included in Windows 10 (recent) and 11. If not, get the "Evergreen Bootstrapper" from [developer.microsoft.com/microsoft-edge/webview2](https://developer.microsoft.com/microsoft-edge/webview2/).
3. **Rust** — download and run `rustup-init.exe` from [rustup.rs](https://rustup.rs/). Accept the defaults (it picks the MSVC toolchain).
4. **Node.js 20 or newer** — download the LTS installer from [nodejs.org](https://nodejs.org/) and accept the defaults.
5. **Git** (to clone the repo) — [git-scm.com](https://git-scm.com/download/win).

Or, with `winget` in PowerShell:

```powershell
winget install Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
winget install Rustlang.Rustup OpenJS.NodeJS.LTS Git.Git
```

</details>

<details>
<summary><b>macOS</b></summary>

```bash
xcode-select --install                                        # Apple's command-line build tools
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh  # Rust
brew install node git                                         # or use the installer from nodejs.org
```

(No Homebrew? Get it from [brew.sh](https://brew.sh/), or install Node from [nodejs.org](https://nodejs.org/).)

</details>

<details>
<summary><b>Linux (Debian/Ubuntu)</b></summary>

```bash
sudo apt update
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev git
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

Then install Node 20+ from [nodejs.org](https://nodejs.org/) or via [nvm](https://github.com/nvm-sh/nvm). Other distros: see [Tauri's prerequisites guide](https://v2.tauri.app/start/prerequisites/).

</details>

**Close and reopen your terminal** after installing so the new tools are on your PATH. Check everything is in place:

```bash
node --version    # v20 or higher
cargo --version   # any recent stable version
```

### 2. Get the code and run it

```bash
git clone https://github.com/JoeOhs/Foundation.git
cd Foundation
npm install
npm run tauri dev
```

The first run compiles the Rust side and can take several minutes; later runs are fast. To build an installable app instead, run `npm run tauri build` — the installer lands in `src-tauri/target/release/bundle/`.

### Troubleshooting

- **`cargo` / `node` not found** — reopen the terminal (or restart Windows) so PATH updates take effect.
- **`link.exe not found` (Windows)** — the C++ Build Tools are missing the "Desktop development with C++" workload; rerun the installer and add it.
- **`webkit2gtk` errors (Linux)** — the system packages in step 1 aren't installed.

## Learn more

- **[Full guide](docs/GUIDE.md)** — every feature in detail, architecture, and the data model
- **[Roadmap](ROADMAP.md)** — what's planned (and what's deliberately never planned)
- **[Themes](docs/THEMES.md)** — the visual design system

## License

Code is [MIT](LICENSE). Texts keep their own status — everything bundled or in
the Library is individually verified public domain, with one disclosed
exception (the CC BY-NC William Davidson Talmud); see `src/library.ts` for the
reasoning behind each entry. A personal, non-commercial project — contributions welcome.

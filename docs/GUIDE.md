# Aula guide

[Gallery](../README.md) · [Installation](INSTALL.md) · [Features](FEATURES.md) · [Qwen4-35B-A3B](FEATURES.md#qwen4-35b-a3b) · [Privacy](#privacy) · [Development](#how-its-built) · [Español](GUIDE.es.md)

## Quick start

**Use it.** Get the installer for your system from the
[latest release](https://github.com/luumlabs/aula/releases/latest). It's free and needs no account.

- **Windows** 10 and 11 (x64 and ARM): `Aula-Setup-<version>.exe`. If SmartScreen shows up, click *More info → Run
  anyway* (Aula isn't code-signed for Windows yet).
- **macOS** 13 or later (Apple Silicon and Intel): `Aula-<version>-mac.dmg`. Drag Aula to *Applications* and open
  it: it's signed with an Apple Developer ID and notarized.
- **Linux** x64 and ARM64: the `.AppImage` (`chmod +x` it, then open it) or, on x64, the `.deb`
  (`sudo apt install ./Aula-<version>-linux-amd64.deb`).
- **Android** 8 or later: `Aula-<version>-android.apk`, a window to Aula running on your Mac, Windows PC, Linux computer or
  [your own server](SERVER.md) (see [Devices](DEVICES.md)).

The first time, Aula asks your name, helps you [pick an AI](#pick-an-ai) and gives you example courses to try. It
updates itself (with the `.deb`, it tells you when a new version is out). Step by step, updating from 0.1.x, Linux notes
and troubleshooting: [installation guide](INSTALL.md).

> [!NOTE]
> Aula is in early access. It works, but you'll find bugs and rough edges, and things change between versions. Please
> don't make it the only way you prepare for an important exam yet, and [tell me](#how-to-help) when something breaks.

**Run it from source** (Node.js 22.12 or later, and Git):

```bash
git clone https://github.com/luumlabs/aula.git && cd aula
npm install
npm run dev
```

The first `npm run dev` downloads Electron and opens the app with hot reload.
Run `npm run dev:demo` for simulated AI, sample courses and study progress in a fresh temporary folder. Add `-- --onboarding` to try the welcome flow.

## Pick an AI

Already pay for ChatGPT or Claude? Aula uses that plan. If not, it can set up a free AI on your computer that works
offline. It picks the best option it finds, and you can change it any time in *Settings → Your AI*. Without any AI, you
can still study the example courses and any course you already have.

- **Claude subscription** (Pro or Max): the official `claude` CLI, signed in. Included in your plan.
- **ChatGPT subscription** (Plus or Pro): *Connect with ChatGPT* in Aula (it uses the official Codex CLI). Included in
  your plan.
- **A model on your computer** runs offline after setup. [Compare local variants](FEATURES.md#choosing-a-local-model)
  for Apple Silicon, dedicated GPUs and CPU. Aula can install a verified model and its engine or use Ollama or LM Studio.
- **An API key** from Anthropic, OpenAI, Google Gemini, OpenRouter, DeepSeek and more, or from any OpenAI-compatible
  service. You pay the provider, with an optional daily limit.

OpenCode works too, if it's installed and signed in. More detail: [docs/FEATURES.md](FEATURES.md#your-ai-in-detail).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="media/screenshots/providers-dark-en.svg">
    <img src="media/screenshots/providers-light-en.svg" width="760" alt="Claude, ChatGPT, Aula's own model on your computer, Ollama, LM Studio, OpenCode, Anthropic, OpenAI, Google Gemini, OpenRouter, DeepSeek, Mistral, Groq, xAI Grok, Xiaomi MiMo and any OpenAI-compatible service">
  </picture>
  <br>
  <sub>Logos are trademarks of their owners and only identify each service (sources in <a href="../THIRD_PARTY_NOTICES.md#ai-provider-logos">THIRD_PARTY_NOTICES.md</a>).</sub>
</p>

## What should I study tonight?

| When you have… | Try this |
| --- | --- |
| A single question | Ask for a graph, quiz or flashcards in chat. Practice there and save only what you want to keep. |
| An exam date | Choose **Prepare for this exam** in Calendar. Add slides, PDFs, a photo of the board or a recording. Aula builds lessons and practice around the material. |
| A few minutes between classes | Open **Today** for a plan across your courses. Rate a flashcard to schedule the next review with FSRS. |
| A wrong answer | Ask the tutor for a hint. The mistakes notebook brings the problem back after 1, 3, 7, 16 and 35 days. |
| Time for a full run | Take a timed mock exam. Open the topic report and practice what you missed. |

**Keep your place.** Tap *Ask on the side* to unpack a step while the tutor keeps going. Save a useful detour
as its own chat. Search your chat history to preview the surrounding messages and jump back to the explanation.
Try asking *“When can I study for 45 minutes tomorrow?”* [How the assistant uses your calendar](FEATURES.md#talking-to-aula).

**Find sources in chat.** Select the globe, type a topic and choose Web + Reddit, Web only, YouTube, Reddit,
social posts or academic papers. Open the source to check it. Select up to five links across searches and add
them to your draft. You can do this without an AI model. For videos, Aula distinguishes public captions from a description.

**Build an illustrated course.** Open **New course → Find images and sources**. Choose a diagram from Wikimedia
Commons, check the credit, then add a paper or a video alongside it. A video description is identified as such
when no captions are available. With web research enabled, the lesson author can also find a picture by topic.

**Ask about a diagram from your teacher.** Add the PDF or photo when you create the course. Mark teacher
materials as official and try “Explain the arrows in the figure on page 4.” A vision model can inspect that
page. A text model can use its captions and recognized text. Aula can keep a cited copy or crop in the lesson
for offline review. On desktop, mark a map, labeled figure or data structure to attach a preview to a question.

**Ask for a simulation directly in chat.** Try “Simulate a train journey. Let me vary time from 0 to 4 hours
and speed from 60 to 100 km/h to see the distance.” Move one control at a time. Small local models get a
short task and Aula checks the scene before showing it. [Examples and local model tests](LABS.md#simulations-in-chat).

**Build a scene for any subject.** Try “Let me drag the tempo and beats per bar to see how long the bar lasts.”
Aula combines illustrated objects, movements and relationships. In the orchard, vary water and sunlight.
In a language lesson, move from yesterday to tomorrow and watch the verb change.
[Design your own scene](LABS.md#scenes-for-any-subject).

**Move the sun and light the bulb.** Open the flask in chat to try **Lab** without a model. Drag the sun,
aim the panel with the red dot, then block part of the light. Pin a reading and see what changes.
Try a lever, a solution, sound waves, a garden or compound growth. You can also enter a function of
`x` and `k`, compare two curves or explore how a narrator changes a story.
[How to make a lab for a lesson](LABS.md).

**[Build an offline website](LABS.md#build-an-offline-website).** Ask “Make a three-page interactive website about
the water cycle.” Move between chapters and check your answers. Or combine 2–6 experiments in the lab.
On desktop, save one HTML file or export separate HTML, CSS and JavaScript files in a ZIP. Open `index.html` after unzipping.

**[Choose what the tutor remembers](MEMORY.md).** Keep your usual preferences, add notes for one course or set a
focus for 24 hours or a week. In **Settings → What Aula remembers**, try a question to see which notes the tutor
would use and why. Personalizing new courses is optional and starts off.

**Aula always on.** In the inbox, see what’s running, stop a check, or choose how many notifications and
follow-ups to allow. Today can suggest a lesson that fits between your classes. Review the time before saving it.

**Moodle and Canvas.** Sign in through Aula’s browser. In **New course**, enable **Find my materials**
to bring in course files. Schedule an inbox check for new assignments. You submit the work yourself.

**Phone and tablet.** Connect your [iPhone, iPad or Android device](DEVICES.md) to the computer or
[server](SERVER.md) that hosts your courses.

### From a question to a watercolor film

*“Show me how a solar panel works.”* In chat or in a lesson, pause the film, scrub back to a step or
choose **Show all** to see the whole diagram. The model describes the steps. Aula paints them on your device.

On desktop you can [save all three steps on one sheet](media/landing/solar-sheet.png) or export a single frame as SVG or PNG.
Circle the part you’re stuck on and choose **Attach marked image** to preview exactly what your tutor will receive.
If your model only reads text, Aula describes the marks without sharing the picture with another provider.

### Rebuild the explanation from memory

What comes between sunlight and a glowing bulb? **Rebuild from memory** hides the captions and shuffles
the scenes. Put them back in order. If you swap two, you can jump back to the first one you missed.

### Draw before you see the answer

Water pours into a cone at a steady rate. At **20% of its capacity**, how high is the water?
Open **Tools → Intuition** and sketch your guess. Compare the two glasses, find the biggest gap and
try the reverse question. The water is already **58.48%** of the way up.

Try panel tilt, garden area, light intensity or your own function. On compatible plots, **Draw from memory**
lets you reconstruct the curve. For authors, the [visual guide](VISUALS.md) and
[example requests](../.agents/skills/aula-experiments/references/requests.json) show how to build these activities.

## Sketchboard

[Watch the 26-second demo](https://luumlabs.github.io/aula/sketchboard.html) · Available on `main` after 0.3.11.

Open **Sketchboard** in Tools or choose **Write by hand** in chat. Use a pen, finger, mouse or trackpad drag. Leave a little space between symbols. Try **y = x² − 1** and choose **Solve** to step through the roots. Clear the sheet and sketch a large parabola. The fitted equation is an estimate. Edit it with the keyboard or switch **Auto** if Aula misreads the ink.

Enable **Practice by hand** during course creation or in a lesson. You can bring an answer into an exercise and check it before submitting. The board stays out of exams.

Basic handwriting recognition and graphing run on your device. For help with a sketch, a diagram or a hint, review the proposed vision model before sending the sheet. Provider charges may apply. Check AI suggestions before using them.

## Privacy

- Your courses, progress, calendar, chats, documents, notes and memory are files on your computer. No account, no ads,
  no analytics.
- A local model processes prompts on your computer. Cloud providers receive the material needed for each task.
  Online features such as web search contact external services.
- The full policy: [docs/PRIVACY.md](PRIVACY.md).

<details>
<summary><b>Everything that can leave your computer, and when</b></summary>

- Your courses, progress, calendar, chats, documents, notes and memory are stored on your computer, in
  `~/Library/Application Support/Aula` (macOS), `%APPDATA%\Aula` (Windows) or `~/.config/Aula` (Linux). You can study
  offline.
- No account, no ads, no analytics. Aula doesn't collect usage data.
- What does leave your computer, and only when it's needed:
  - when a personal server enables browser sign-in, the browser authenticates with its administrator’s OIDC provider (such as Pocket ID). That provider sees the sign-in and IP address.
  - what the AI needs for each task goes to the AI provider you picked (nothing does if you use a local model);
  - when you choose *Show GPU offers*, Aula asks VRAMfarm for its public catalog. VRAMfarm receives the connection’s IP
    address. A later inference request through a rental tunnel sends its prompts and included course material to your rented server.
  - *Manage my instances* in Aula Desktop optionally uses a VRAMfarm API token to check your balance, account readiness,
    instance IDs, states and charges. Stopping an instance requires a separate confirmation. Aula keeps the token in memory
    while this section is open and sends it only to VRAMfarm’s management API. No token goes to a model or paired device.
    Checking or changing Ollama memory through your tunnel uses the model name and, for a preload, your chosen context size.
  - With web search on, the globe in chat sends the terms you submit to Exa, or to YouTube for video searches.
    You can select DuckDuckGo instead. The search box starts empty and keeps your chat draft separate.
    AI searches use DuckDuckGo unless you enable *Use Exa and YouTube with AI* in *Privacy and data*.
    Reading a page or captions contacts the source site. Wikipedia may receive a query for reference searches
    or if a general web search fails. Your chosen AI provider receives any links you send in chat.
  - images come from Wikimedia Commons, and the pages you open on your study platform come from that platform;
  - calendar links you subscribe to, and links you add as course materials, are fetched from those sites;
  - the OCR language data, from the jsDelivr CDN, the first time Aula reads a photo, and on Linux the spell-check
    dictionary for your language, once, from Google's servers;
  - downloads you ask for: the local AI engine and models from GitHub and Hugging Face, and Codex from GitHub;
  - the update check, which asks GitHub for the latest version without sending any identifier (GitHub still sees your
    IP address, as with any download).
- API keys, platform sessions and private calendar links are encrypted with your system's keychain (Keychain on macOS,
  DPAPI on Windows, GNOME Keyring or KWallet on Linux). Aula's browser has its own profile and never touches yours. The
  app doesn't ship with any keys inside.
- An exported course (`.aulapack`) never includes your keys, and you decide whether it includes your progress.
- *Settings → Privacy and data* opens your data folder, exports everything as a `.zip` (without keys or platform
  sessions) or deletes all your data.

</details>

## How to help

<a href="https://github.com/luumlabs/aula/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22"><img src="https://img.shields.io/github/issues/luumlabs/aula/good%20first%20issue?style=flat-square&label=good%20first%20issues&color=B8502D" alt="Open good first issues"></a>

Aula is made in the open, and you don't need to be an expert to help.

- **Pick a [good first issue](https://github.com/luumlabs/aula/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22).**
  Each one is small, names the files to touch and says how to check it: a unit converter fix, new formulas, tests, a
  translation. Comment on it so nobody else starts the same one.
- **Report what breaks.** [Open a bug report](https://github.com/luumlabs/aula/issues/new?template=bug_report.yml) with
  what you did, what happened, your system, Aula's version (*Settings → About*) and your AI. Issues are public, so never
  paste keys, passwords, private calendar links or anything personal.
- **Suggest an idea** [here](https://github.com/luumlabs/aula/issues/new?template=idea.yml).
- **Translate.** The interface is in English, Spanish and Simplified Chinese. Issues labelled
  [translation](https://github.com/luumlabs/aula/labels/translation) are a good way in.
- **Tell someone who's studying**, or share Aula in your class group. It helps more than you'd think.
- **Sponsor it** through [GitHub Sponsors](https://github.com/sponsors/luumlabs), monthly or once. Aula is free and will
  stay free.

To work on the code, [run it from source](#quick-start): it takes three commands, and `AULA_FAKE_AI=1` gives you a
simulated AI, so you don't need a key. Then start with [CONTRIBUTING.md](../CONTRIBUTING.md) and
[How it's built](#how-its-built). Security problems go privately: see [SECURITY.md](../SECURITY.md).

## Community

Aula grows in public. To follow along, see how it's going or ask something that isn't a bug, I'm on Reddit as
[u/astrolafi](https://www.reddit.com/user/astrolafi).

## How it's built

Aula is an Electron app written in TypeScript and React. The same app runs without a window as a server
([`--server` or the Docker image](SERVER.md)), and the phone and tablet apps are windows to it.

```mermaid
flowchart LR
  subgraph app["Aula · desktop or --server"]
    direction LR
    ui["Interface<br/>React · src/renderer"]
    preload["Preload bridge<br/>src/preload"]
    shell["Main process<br/>src/main/electron"]
    services["Services<br/>src/main/services"]
    engine["Study engine<br/>src/engine"]
    ui -->|"typed IPC"| preload --> shell --> services
    ui -.-> engine
    services -.-> engine
  end
  phones["iPhone · iPad · Android<br/>native/"] -->|"Tailscale"| shell
  cli["CLI agents<br/>Claude Code · Codex · OpenCode"] -->|"stdio"| mcp["MCP bridge<br/>src/main/mcp"] --> services
  services -->|"JSON"| data[("Your data folder")]
  services -->|"prompts"| ai["Your AI<br/>API key · llama.cpp · Ollama"]
  services -->|"read-only"| lms["Study platforms<br/>Moodle · Canvas · Blackboard"]
```

<details>
<summary><b>Where things live, commands and environment variables</b></summary>

| Folder | What's there |
| --- | --- |
| `src/renderer` | The React interface. Every text goes through i18n (`i18n/locales/{en,es,zh-CN}`) |
| `src/preload` | The only bridge between the interface and the main process (`window.aula`), with `contextIsolation` and a sandbox |
| `src/main/electron` | The only code that imports Electron: windows, the typed IPC, the keychain, updates, the device server |
| `src/main/services` | Plain Node: courses, AI providers, the agents that build courses, the tutor, file import, study platforms |
| `src/engine` | Pure TypeScript shared by both sides: grading, exact math, FSRS, chemistry, the course validator |
| `src/main/mcp` | The MCP bridge that lets Claude Code, Codex and OpenCode use Aula's tools |
| `native/` · `server/` | The iPhone/iPad and Android apps, the Tailscale sidecar, and Aula as a headless server (`--server`, Docker) |

| Command | What it does |
| --- | --- |
| `npm run typecheck` | TypeScript for the main process and the interface |
| `npm test` | Unit tests (vitest) |
| `npm run build` | Builds into `out/` |
| `npm run e2e` | Builds and runs the end-to-end tests on the real Electron app with a simulated AI (on Linux, prefix it with `xvfb-run -a`) |
| `npm run dist:mac` · `dist:win` · `dist:linux` | Installers into `release/` |

Handy environment variables: `AULA_HOME` (use another data folder), `AULA_FAKE_AI=1` (a simulated AI) and
`AULA_NO_UPDATES=1`.

The app is built with Electron 44, React 19, TypeScript and Tailwind CSS 4. The study engine in `src/engine` (grading,
exact math, FSRS, chemistry, the course validator) is plain TypeScript shared by the main process and the interface.
The Node services in `src/main/services` handle courses, AI providers, the agents, the assistant, automations, file
import and study platforms, and only `src/main/electron` talks to Electron. The interface and the main process talk
over one typed IPC channel, with `contextIsolation`, a sandbox and a strict CSP. There are more notes for developers in
[`CLAUDE.md`](../CLAUDE.md).

</details>

Before a pull request, read [CONTRIBUTING.md](../CONTRIBUTING.md). The code rules, IPC contracts and data formats are in
[CLAUDE.md](../CLAUDE.md), and releases in [docs/PUBLISHING.md](PUBLISHING.md).

## Thanks

Aula is built on a lot of open source work, mainly [Electron](https://www.electronjs.org),
[React](https://react.dev), [Vite](https://vite.dev), [Tailwind CSS](https://tailwindcss.com),
[three.js](https://threejs.org), [KaTeX](https://katex.org), [PDF.js](https://mozilla.github.io/pdf.js/) and
[Tesseract.js](https://tesseract.projectnaptha.com). When you ask for it, Aula also downloads
[llama.cpp](https://github.com/ggml-org/llama.cpp), the open models you choose and the
[Codex CLI](https://github.com/openai/codex). The full list of components and their licenses is in
[`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md), and every installed copy carries the license text of each package
inside it (`THIRD_PARTY_LICENSES.txt`, next to the app's resources).

Many of Aula's figures (diagram shapes such as pyramids, Venn diagrams and mind maps, molecules drawn from SMILES,
drawings that move, «mark and ask the tutor», countries on maps) are adapted from
[Sketchy](https://github.com/ddkbs/sketchy) by ddkbs, under the MIT license. Thank you!

## License

Aula is free and open source under the [GNU Affero General Public License v3.0 only](../LICENSE.md) (AGPL-3.0-only).
Copyright © 2026 Luum Labs. It comes with no warranty. In short:

- You can use it for anything, study how it works, change it and share it.
- If you share a modified version, or let people use it over a network, you must offer them
  its complete source code under this same license.
- A modified version needs its own name and icon. You can copy and change the code and the artwork, but a modified
  version can't be called "Aula" or use Aula's icon. Unmodified copies can keep both. The exact terms (section 7) are
  in [`NOTICE.md`](../NOTICE.md).
- Third-party components keep their own licenses: see [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md).
- To take part in the project, see [`CONTRIBUTING.md`](../CONTRIBUTING.md) and the [Code of Conduct](../CODE_OF_CONDUCT.md).

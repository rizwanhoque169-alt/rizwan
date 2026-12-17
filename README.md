# RIZWANUL HOQUE — Portfolio

A static website. There is no build step and no server code. Every path is relative, so it works on GitHub Pages and from any folder.

## What is inside
| Path | What it is |
|---|---|
| `index.html` | **First page: the welcome screen** (your `Final-Portfolio-Orange.html`). Its "enter the website" button fades out and opens `portfolio.html` |
| `portfolio.html` | The full portfolio (hero + 192-frame scroll animation, highlights, About, Skills, Selected Work, Contact) |
| `frames/frame_0001.png … frame_0192.png` | Your 192 original frames for the scroll animation (never modified) |
| `labs/` | Four working code editors: `html-lab.html`, `css-lab.html`, `javascript-lab.html`, `gsap-lab.html` (+ `lab.css`, `lab.js`) |
| `projects/` | Four frontend demo pages: Rizwan Creative Studio, MotionVerse 3D, SmartDesk, PixelCraft Digital |
| `assets/projects/` | Selected Work images `project-1.jpg … project-4.jpg` |
| `assets/pixelcraft/` | The six PixelCraft gallery images (SVG) |
| `serve.sh` | Optional local preview script |

Project 1's portrait is looked up at `projects/project-1.jpg` first, then `assets/projects/project-1.jpg`. Your own file in `projects/` wins. (If it is only in `assets/projects/`, the browser may log one harmless 404 for the first path.)

## Publish on GitHub Pages — from an Android tablet
1. In Chrome open **github.com** and sign in (or create a free account). Tap ⋮ → **Desktop site**.
2. Tap **+ → New repository**. Name it (for example `portfolio`), choose **Public**, tap **Create repository**.
3. In the Files app, **unzip** this ZIP. Open the `proj` folder.
4. On the repository page choose **uploading an existing file**. Select everything INSIDE `proj`: `index.html`, `README.md`, `serve.sh`, and the folders `frames`, `labs`, `projects`, `assets`. Keep the folder structure. The 192 frames are large (about 140 MB), so upload the `frames` folder in a few batches and **Commit changes** after each batch.
5. Open **Settings → Pages**. Under *Build and deployment* choose **Deploy from a branch**, Branch **main**, folder **/ (root)**, then **Save**.
6. Wait about a minute. Your site is at `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

Tip: if a page looks unchanged after an update, reload once (Chrome may keep the old copy).

## Preview locally (optional)
On a computer, or in Termux on Android: `cd proj && python3 -m http.server 8080`, then open `http://localhost:8080`. (`./serve.sh` does the same.)
Opening `index.html` directly from the Files app can work, but some Chrome/Android versions block it. GitHub Pages is the reliable route.

## How the first page works
Opening the site URL shows `index.html` (the orange welcome page). It loads no portfolio images or frames, so the intro stays light. Tapping **enter the website** fades the page out and opens `portfolio.html`, which loads the frames. The browser **Back** button from the portfolio returns to the welcome page; the labs and demos have their own **Back to Portfolio** links that go straight to `portfolio.html`. You can also open `portfolio.html` directly.

## Notes
- **Code Labs:** your code runs in a sandboxed frame, isolated from the portfolio. **Save Code** uses localStorage: it stays on that browser/device and is not synced online. The GSAP lab loads GSAP 3.12.5 from a CDN (cdnjs, then jsDelivr), so it needs internet. An endless loop (`while(true){}`) in your own lab code can still freeze that browser tab; just close and reopen the tab.
- **First load:** the lossless PNG frames are large. The page loads only the frames near your scroll position first and fetches the rest quietly in the background, pausing while you scroll, tap or navigate.
- **Edit content:** change text directly in `index.html`. Replace project images by saving a new file with the same name. To connect real source code, put the URL in `data-repo="…"` on a card's View Code button.

## What was verified (and what was not)
Verified in desktop Chromium with touch emulation at 390 px, 768 px and 960×600: the welcome page, Enter transition and Back button (also from a GitHub-Pages-style sub-folder URL), navigation links, repeated taps, open-and-return cycles, double-taps on cards, frame loading under a throttled network, the four labs, the PixelCraft gallery, project cards and image paths.
**Not verified on a real device or live host:** real Android Chrome (URL-bar resizing, real back-forward cache, clipboard), the real GSAP library loading from its CDN, Google Fonts, and an actual GitHub Pages deployment.

## RIZWAN GPT (floating assistant: Demo Mode + optional live AI)
A draggable gold button (your `</>` logo) on `portfolio.html` opens a chat panel in English, Bengali (বাংলা) or Hindi (हिन्दी).
- **Demo Mode (default):** answers come from a built-in knowledge base. No network calls. Works on GitHub Pages as it is.
- **Live AI (optional):** a separate Node.js + Express backend (`backend/`) calls Google's official Gemini API (`gemini-2.5-flash` with free-tier access). The API key stays on the backend only. Turn it on by putting the backend address in `assets/rizwan-gpt/config.js` (`endpoint`). If the backend is unreachable the assistant shows a clear message and falls back to Demo Mode.
- Files: `assets/rizwan-gpt/config.js` (backend address, no secrets), `rizwan-gpt-kb.js` (Demo Mode knowledge), `rizwan-gpt.js` (interface + engine), `logo.png`.
- **Never commit a `.env` file or an API key.** `.gitignore` (project root and `backend/`) already excludes `.env`.
- Full backend guide (Android/Termux, deploying on Render, testing): `backend/README.md`.
- Chat history lives in the browser tab (sessionStorage) and is cleared when the tab is closed; the backend stores nothing.

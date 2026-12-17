# RIZWAN GPT Backend (Node.js + Express + Google Gemini API)

A secure, high-performance Node.js backend that enables RIZWAN GPT on the portfolio to access Google's official **Gemini API** (`gemini-2.5-flash` with free-tier access) **without ever exposing the API key to client browsers or GitHub**.

The portfolio website makes requests to `POST /api/chat` on this backend; the backend securely signs the request with `GEMINI_API_KEY` and calls the Google Generative Language API.

```
Visitor's Browser (GitHub Pages / Local)  ──►  This Backend (Render / Phone / Server)  ──►  Google Gemini API
              No Secrets Here                               GEMINI_API_KEY Lives Here Only
```

## Features & Security
- **Official Google Gemini API:** Uses Google's free-tier `gemini-2.5-flash` model.
- **Strict Privacy:** The backend stores zero user logs, zero databases, and zero conversation content. Server logs record only execution outcome and latency.
- **Strict Key Isolation:** `GEMINI_API_KEY` is loaded from `backend/.env` or server environment variables. It is never included in frontend JavaScript, HTML, network responses, or client logs.
- **CORS Protection:** Only authorized websites specified in `ALLOWED_ORIGINS` may communicate with the backend.
- **Input Validation & Rate Limiting:** Sliding-window rate limiting per IP address, message length clamping, and payload size bounds prevent abuse.
- **Conversational Memory:** Preserves multi-turn conversation context across follow-up questions during the user's active session.
- **Graceful Fallback:** If the backend is sleeping, rate-limited, or unreachable, RIZWAN GPT smoothly switches to local Demo Mode with clear notification.

## Backend Architecture
| File | Purpose |
|---|---|
| `src/server.js` | Express server setup, middleware, security headers, and routes |
| `src/handlers.js` | Request validation, sliding-window rate limiter, CORS enforcement, and error mapping |
| `src/gemini.js` | Google Gemini API client (`generateContent`), role alternation, thinking filter, timeout & error mapping |
| `src/prompt.js` | RIZWAN GPT personality, verified portfolio knowledge, multilingual rules, and coding assistant instructions |
| `src/config.js` | Environment configuration, origin parser, and API key validator |
| `src/validate.js` | JSON structure validation and character sanitization |
| `src/limiter.js` | Memory-efficient sliding-window rate limiter |
| `test/backend.test.js` | Automated test suite (`pnpm test` or `npm test`) |
| `.env.example` | Template for environment configuration |
| `.env` | Local secret environment file (excluded by `.gitignore`) |

## Environment Variables
| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Your secret API key from Google AI Studio (**required for live AI**) |
| `GEMINI_MODEL` | Gemini model name (default: `gemini-2.5-flash`) |
| `ALLOWED_ORIGINS` | Comma-separated list of allowed URLs (e.g., `https://yourname.github.io,http://localhost:8080`) |
| `PORT` | Port number to listen on (default: `3000`) |
| `TRUST_PROXY` | Set to `1` when hosted behind a proxy (Render, Railway), `0` when running directly |
| `RATE_LIMIT_PER_MINUTE` | Max requests per minute per IP (default: `12`) |
| `RATE_LIMIT_PER_HOUR` | Max requests per hour per IP (default: `120`) |
| `MAX_CONCURRENT` | Max simultaneous upstream calls (default: `10`) |
| `MAX_TOKENS` | Max tokens generated per reply (default: `1024`) |
| `AI_TIMEOUT_MS` | Max milliseconds before request timeout (default: `35000`) |

---

## 1. Getting a Free Google Gemini API Key
1. Go to [Google AI Studio](https://aistudio.google.com/apikey) and sign in with your Google account.
2. Click **Create API key** (select or create a Google Cloud project).
3. Copy your API key once. Keep it private.
4. Paste it directly into your local `backend/.env` file:
   ```bash
   GEMINI_API_KEY=AIzaSy...
   ```
   *Never commit `.env` to GitHub or paste it in public forums.*

---

## 2. Running Locally (Phone / Tablet / PC)

1. Open a terminal (e.g. Termux on Android, macOS/Linux shell, or Windows terminal).
2. Navigate to the backend directory:
   ```bash
   cd proj/backend
   ```
3. Install dependencies:
   ```bash
   pnpm install
   # or npm install
   ```
4. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
5. Edit `.env` to configure your `GEMINI_API_KEY` and set `ALLOWED_ORIGINS`:
   ```bash
   # In .env:
   GEMINI_API_KEY=your_actual_gemini_key_here
   ALLOWED_ORIGINS=http://localhost:8080,http://127.0.0.1:8080,http://localhost:3000
   TRUST_PROXY=0
   ```
6. Run automated tests:
   ```bash
   pnpm test
   ```
7. Start the server:
   ```bash
   pnpm start
   ```
   You should see:
   ```
   RIZWAN GPT backend listening on port 3000
   Provider: Google Gemini API
   Model: gemini-2.5-flash
   Gemini API key configured: yes
   ```
8. Verify health in another terminal or browser:
   ```bash
   curl -s http://localhost:3000/api/health
   # Returns: {"ok":true,"ai":true,"provider":"gemini","model":"gemini-2.5-flash"}
   ```

---

## 3. Connecting the Frontend Portfolio Website

In `assets/rizwan-gpt/config.js`:
- For local testing:
  ```javascript
  window.RIZWAN_GPT_API = {
    endpoint: 'http://localhost:3000',
    timeoutMs: 35000
  };
  ```
- For production:
  ```javascript
  window.RIZWAN_GPT_API = {
    endpoint: 'https://your-backend-app.onrender.com',
    timeoutMs: 35000
  };
  ```
- If the endpoint is empty `''` or the backend is offline, the assistant automatically answers from the built-in knowledge base (Demo Mode).

---

## 4. Production Deployment (Free on Render or Railway)

GitHub Pages hosts only static files, so this lightweight backend runs on a Node.js host.

### Deploying to Render:
1. Push your project to GitHub (note: `.gitignore` protects your `.env` from ever being pushed).
2. Go to [Render](https://render.com) and click **New +** → **Web Service**.
3. Connect your repository.
4. Set the following settings:
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `pnpm install` (or `npm install`)
   - **Start Command:** `node src/server.js`
   - **Instance Type:** `Free`
5. Under **Environment Variables**, add:
   - `GEMINI_API_KEY`: Your Google Gemini API key
   - `ALLOWED_ORIGINS`: `https://YOUR-USERNAME.github.io` (your portfolio URL, no trailing slash)
   - `TRUST_PROXY`: `1`
6. Click **Deploy Web Service**.
7. Once live, test the endpoint:
   `https://your-service.onrender.com/api/health`
8. Update `assets/rizwan-gpt/config.js` with your production URL and push to GitHub Pages.

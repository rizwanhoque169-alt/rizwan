/* RIZWAN GPT — Live AI Settings
   PUBLIC CLIENT CONFIGURATION: This file is public and must NEVER contain any secret keys.
   All secret keys (GEMINI_API_KEY) live strictly inside backend/.env on the server.

   - endpoint: The URL of your RIZWAN GPT backend server (no trailing slash, no "/api/chat").
     - Local development: 'http://localhost:3000'
     - Production deployment: 'https://your-backend-app.onrender.com'
     - Demo Mode only: leave ''
   - If the backend is temporarily sleeping or unreachable, RIZWAN GPT smoothly falls back to Demo Mode. */
window.RIZWAN_GPT_API = {
  endpoint: 'http://localhost:3000',
  timeoutMs: 35000
};

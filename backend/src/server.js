'use strict';
const path = require('path');
const express = require('express');
const { loadEnvFile, loadConfig, readApiKey } = require('./config');
const { createHandlers } = require('./handlers');

loadEnvFile(path.join(__dirname, '..', '.env')); /* local runs: reads backend/.env (never committed) */
const config = loadConfig(process.env);
const h = createHandlers(config);

const app = express();
app.disable('x-powered-by');
if (config.trustProxy) app.set('trust proxy', config.trustProxy);

app.get('/', h.root);
app.get('/api/health', h.health);
app.options('/api/health', h.preflight);
app.options('/api/chat', h.preflight);
app.post('/api/chat', h.chat);
app.all('/api/chat', h.methodNotAllowed);
app.use(h.notFound);
app.use(h.errorHandler);

app.listen(config.port, () => {
  console.log('RIZWAN GPT backend listening on port ' + config.port);
  console.log('Provider: Google Gemini API');
  console.log('Model: ' + config.model);
  console.log(
    'Gemini API key configured: ' +
      (readApiKey(process.env) ? 'yes' : 'NO - set GEMINI_API_KEY in backend/.env')
  );
  console.log(
    'Allowed website origins: ' +
      (config.allowedOrigins.length
        ? config.allowedOrigins.join(', ')
        : 'NONE - set ALLOWED_ORIGINS or browsers will be refused')
  );
});

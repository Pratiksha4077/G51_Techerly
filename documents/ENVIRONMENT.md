# Environment Variables Reference

This document outlines all environment variables utilized across the backend server and frontend client applications.

---

## 1. Backend Server (`.env`)

The backend reads configuration from `.env` in the root project directory via `config/index.js` and `dotenv`.

| Variable | Type | Default | Description | Required? |
|---|---|---|---|---|
| `HOSTNAME` | String | `localhost` | Hostname/interface for the Express server to bind to. | Optional |
| `PORT` | Number | `3000` | Port for the Express server. | Optional |
| `NODE_ENV` | String | `development` | Runtime environment (`development` or `production`). In development, CORS is enabled and morgan logs to console. | Optional |
| `DB_URI` | String | `mongodb://localhost:27017/test-debe` (`debe` in `.env.example`) | MongoDB connection URI for local MongoDB or Atlas. For Atlas, include the target database name in the path (for example, `/debe`) and keep credentials in the ignored root `.env` file. | Optional (Required in Prod) |
| `SESSION_EXPIRATION` | Number | `604800000` (7 days) | Express session duration in milliseconds. | Optional |
| `SESSION_SECRET` | String | `setup_dotenv_file_for_security` | Secret used to sign session cookies. Must be changed in production. | **Required in Prod** |
| `JWT_EXPIRY` | Number | `3600000` (1 hour) | Access token expiration lifetime in milliseconds. | Optional |
| `JWT_REFRESH_EXPIRY` | Number | `2592000000` (30 days) | Refresh token expiration lifetime in milliseconds. | Optional |
| `JWT_SECRET` | String | `setup_dotenv_file_for_security` | Cryptographic secret used by Passport JWT strategies. Must be changed in production. | **Required in Prod** |
| `GOOGLE_API_KEY` | String | — | Google API key with YouTube Data API v3 enabled. Used when creating a lesson to automatically fetch video length. | Optional for dev |
| `GEMINI_API_KEY` | String | — | Gemini API key used to generate video-segment findings and teacher recommendations from the transcript and student feedback. Falls back to `GOOGLE_API_KEY` when unset (the Google key must have Gemini API access enabled). | Optional; configure this, `GOOGLE_API_KEY`, or `HF_TOKEN` for AI recommendations |
| `HF_TOKEN` | String | — | Hugging Face Inference API token used as a fallback AI provider when Gemini is unavailable. | Optional; configure this or `GEMINI_API_KEY` for AI recommendations |
| `HF_MODEL` | String | `Qwen/Qwen2.5-7B-Instruct:fastest` | Hugging Face Inference Providers chat model used only when the Gemini request fails and an HF token is configured. | Optional |
| `MG_APIKEY` | String | — | Mailgun API Key. Required to deliver password-reset emails. | Optional for dev |
| `MG_DOMAIN` | String | — | Mailgun sending domain for outgoing transactional emails. | Optional for dev |
| `DEPLOYMENT_HOST` | String | — | SSH host/IP address for PM2 production deployment (`ecosystem.config.js`). | Optional |
| `DEPLOYMENT_USER` | String | — | SSH user for PM2 production deployment. | Optional |
| `DEPLOYMENT_KEY` | String | — | Path to SSH private key for PM2 deployment. | Optional |

---

### MongoDB Atlas

1. In Atlas, create a database user and add the application server's public IP address under **Network Access**. Do not use an unrestricted IP rule for a deployed application.
2. Copy the cluster's `mongodb+srv` connection string, replace the username/password placeholders, and specify a database name such as `debe` before the query string.
3. Put that URI in the root `.env` as `DB_URI`. URL-encode any reserved characters in the database user's password.
4. Start the server with `yarn dev:s`. Startup waits for MongoDB and exits with an error if the connection fails.

The existing Mongoose schemas in `database/models/` define validation and indexes used by the app. MongoDB collections are created automatically when the app first writes to each model; they may not appear in Atlas until data is inserted.

## 2. Frontend Client (`client/.env`)

The React application (Create React App) reads configuration prefixed with `REACT_APP_` at build/start time.

| Variable | Type | Default | Description | Required? |
|---|---|---|---|---|
| `PORT` | Number | `8080` | Port for the Webpack dev server. Set in `client/.env`. | Optional |
| `REACT_APP_API_URL` | String | `http://localhost:3000/api` | Base URL for the Express API during local development. When the frontend is accessed from a non-localhost host and this points to localhost, the client uses the same-origin `/api/` path so forwarded ports can proxy API requests and preserve authentication cookies. In production builds, the client automatically resolves to `/api/`. | Optional when using the same-origin API proxy |
| `REACT_APP_MOBILE_API_URL` | String | — | Optional local static IP for testing student video interactions on mobile devices on the local network. | Optional |

---

## Setup Instructions

Create the environment files from the provided templates:

```bash
# Root backend configuration
cp .env.example .env

# Frontend configuration
cp client/.env.example client/.env
```

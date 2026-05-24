# Hermes Mobile Companion

Unofficial mobile companion app for Hermes Agent.

Hermes Mobile Companion lets you connect to your own Hermes Agent API Server from iOS / Android and run agent tasks from your phone.

## MVP scope

- Save Hermes API base URL and API key locally with Expo SecureStore
- Check `/health`
- Send chat messages to `/v1/chat/completions`
- Display assistant replies
- Keep the app client-only; no hosted backend in MVP

## Out of scope for MVP

- Hosted relay service
- Multi-user account system
- One-tap dangerous command approval
- Direct storage of provider API keys
- App-side autonomous agent logic

## Architecture

```text
Mobile app
  -> Hermes API Server
  -> Hermes Agent
  -> tools / terminal / Claude Code / Codex / Zapier MCP
```

The app does not run an agent itself. Hermes remains the execution boundary.

## Hermes API Server requirement

Enable the Hermes API Server and expose it through a secure HTTPS endpoint.

Recommended minimum server-side settings:

- API key required (`API_SERVER_KEY`)
- HTTPS via Cloudflare Tunnel, Tailscale, or equivalent
- CORS configured only for trusted origins when using web
- Do not expose an unauthenticated API server to the internet

## Development

```bash
npm install
npm run ios
# or
npm run android
```

## First connection test

1. Start Hermes gateway with API Server enabled.
2. Open the app.
3. Enter base URL, for example `https://your-hermes.example.com` or `http://localhost:8642` for simulator-local tests.
4. Enter the API key.
5. Tap `Health check`.
6. Send a message.

## Roadmap

See `docs/IMPLEMENTATION_PLAN.md`.

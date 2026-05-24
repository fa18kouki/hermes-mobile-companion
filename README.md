# Hermes Mobile Companion

Unofficial mobile companion app for Hermes Agent.

Hermes Mobile Companion lets you connect to your own Hermes Agent API Server from iOS / Android and run agent tasks from your phone.

## MVP scope

- Save Hermes API base URL and API key locally with Expo SecureStore
- Check `/health`
- Send chat messages to `/v1/chat/completions`
- Display a local session chat history
- Provide safe prompt presets for Claude Code / Codex / OpenCode delegation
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

Relevant environment variables:

```bash
API_SERVER_ENABLED=true
API_SERVER_HOST=127.0.0.1
API_SERVER_PORT=8642
API_SERVER_KEY=replace-with-a-long-random-token
API_SERVER_CORS_ORIGINS=http://localhost:8081

hermes gateway run
```

For network access, keep `API_SERVER_KEY` enabled and expose through a narrow HTTPS tunnel instead of binding a public unauthenticated server.

## Development

```bash
npm install
npm run typecheck
npm run ios
# or
npm run android
```

## Manual API smoke test

Use a placeholder key in docs and your real key only in your local shell.

```bash
export HERMES_BASE_URL="http://127.0.0.1:8642"
export AUTH_SCHEME="Bearer"
export TOKEN="replace-with-your-local-api-server-key"

curl -i \
  -H "Authorization: ${AUTH_SCHEME} ${TOKEN}" \
  "$HERMES_BASE_URL/health"

curl -s \
  -H "Authorization: ${AUTH_SCHEME} ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "hermes-agent",
    "stream": false,
    "messages": [{"role": "user", "content": "Reply with one short sentence confirming Hermes mobile smoke test."}]
  }' \
  "$HERMES_BASE_URL/v1/chat/completions"
```

Expected result:

- `/health` returns HTTP 200 or a clear authenticated status response.
- `/v1/chat/completions` returns an OpenAI-compatible `choices[0].message.content` field or a clear Hermes error.

## First connection test from app

1. Start Hermes gateway with API Server enabled (`hermes gateway run` locally, or your installed gateway service).
2. Open the app.
3. Enter base URL:
   - iOS simulator: `http://127.0.0.1:8642`
   - Android emulator: usually `http://10.0.2.2:8642`
   - Physical device: use an HTTPS tunnel or LAN URL reachable from the phone
4. Enter the API key.
5. Tap `Save`.
6. Tap `Health`.
7. Send a short message.
8. Confirm the assistant reply appears in `Session chat`.

## Security notes

- The API key is stored with Expo SecureStore on-device.
- The app never needs provider API keys such as OpenAI, Anthropic, or xAI keys.
- Presets only populate prompt text. They do not bypass Hermes server approvals.
- Treat any exposed Hermes API endpoint as powerful remote-control infrastructure.

## Roadmap

See `docs/IMPLEMENTATION_PLAN.md`.

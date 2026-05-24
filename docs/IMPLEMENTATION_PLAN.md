# Hermes Mobile Companion Implementation Plan

> For Hermes: Use subagent-driven-development or Claude Code print mode to implement this plan task-by-task.

Goal: Build and publish an unofficial mobile companion app that controls a user's own Hermes Agent instance from iOS / Android.

Architecture: The app is a thin secure client. Hermes Agent remains the execution engine through the existing API Server. The first release avoids a hosted backend; later releases may add a push/relay service.

Tech Stack: Expo SDK 56, React Native 0.85, TypeScript, Expo SecureStore, Hermes Agent API Server.

---

## Product principles

1. Security first: no unauthenticated remote control.
2. Client-only MVP: do not collect users' Hermes credentials on Runtime Studio servers.
3. Hermes is the source of truth: sessions, tools, approvals, memory, and skills remain in Hermes.
4. Start with developers/AI-heavy users, not general consumers.
5. Avoid capacity creep: ship chat + health first, then runs/approvals.

---

## Milestone 0: Repository bootstrap

Status: complete.

Deliverables:
- Expo TypeScript app scaffold
- README
- Implementation plan
- Basic app UI for settings, health check, and chat
- GitHub repository
- Linear project and issues

Verification:
- `npm run web` or `npm run ios` starts the app
- TypeScript compile passes through Expo bundler

---

## Milestone 1: API connection MVP

Status: API-level smoke test passed on local Hermes API Server; simulator/device UI validation remains.

Objective: Let a user connect to a Hermes API Server and send one chat message.

Files:
- `App.tsx`
- `src/api/hermes.ts`
- `src/storage/settings.ts`

Tasks:
1. Store `baseUrl` and `apiKey` in SecureStore.
2. Implement `getHealth(baseUrl, apiKey)`.
3. Implement `sendChatCompletion(baseUrl, apiKey, message)`.
4. Build one-screen UI:
   - base URL input
   - API key input
   - save button
   - health check button
   - message input
   - send button
   - response panel
5. Verify against local `http://127.0.0.1:8642` or tunnel URL.

Acceptance criteria:
- A saved API key survives app restart.
- Health check shows success/failure clearly.
- Chat response is displayed.
- Errors show actionable messages.

---

## Milestone 2: Run mode and streaming progress

Objective: Support long-running Hermes jobs.

API endpoints:
- `POST /v1/runs`
- `GET /v1/runs/{run_id}`
- `GET /v1/runs/{run_id}/events`
- `POST /v1/runs/{run_id}/stop`

Tasks:
1. Add `createRun(prompt)` API wrapper.
2. Add `getRun(runId)` polling fallback.
3. Add SSE event stream support where React Native runtime allows it; otherwise use polling.
4. Add run log screen.
5. Add stop button.

Acceptance criteria:
- User can start a long task and leave it running.
- App shows progress events or periodic status.
- Stop button interrupts the run.

---

## Milestone 3: Claude Code / Codex execution presets

Objective: Make coding-agent delegation easy from mobile without exposing unsafe defaults.

Presets:
- Review only: `Read`
- Edit allowed: `Read,Edit,Write`
- Test allowed: `Read,Edit,Write,Bash(npm test*),Bash(npm run*),Bash(git diff*)`

Tasks:
1. Add coding task form:
   - working directory
   - task prompt
   - agent selector: Hermes / Claude Code / Codex / OpenCode
   - permission preset
   - max turns
2. Generate a safe Hermes prompt that instructs Hermes to call the selected CLI.
3. Require extra confirmation for Bash-enabled presets.
4. Display resulting diff summary.

Acceptance criteria:
- User can ask Hermes to run Claude Code in a repository.
- Bash-enabled tasks require confirmation.
- The app never auto-approves destructive commands.

---

## Milestone 4: Approval workflow

Objective: Allow safe mobile approval of pending Hermes actions.

API endpoints:
- `POST /v1/runs/{run_id}/approval`

Tasks:
1. Detect approval-waiting events.
2. Show command/tool details.
3. Add Approve / Deny with two-step confirmation for destructive-looking actions.
4. Persist approval history locally.

Acceptance criteria:
- Approval UI clearly shows what will happen.
- Deny path works.
- Dangerous actions are harder to approve accidentally.

---

## Milestone 5: Publish beta

Tasks:
1. Add app icon and splash.
2. Add privacy policy.
3. Add security warning screen.
4. Prepare TestFlight and Android Internal Testing.
5. Record demo video.
6. Publish GitHub README with setup screenshots.

Acceptance criteria:
- TestFlight build installable.
- Android internal build installable.
- At least one external Hermes user can connect to their own instance.

---

## Security rules

- API key must be stored in SecureStore only.
- Do not send Hermes API keys to a Runtime Studio server in MVP.
- Warn users before connecting to non-HTTPS URLs, except local development.
- Never default to `--dangerously-skip-permissions`.
- Treat tool approval as a security-critical flow.
- Log enough metadata for user review, but do not log secrets.

---

## Open questions

- Official vs unofficial naming and trademark posture.
- Whether to add hosted push relay in v1 or v2.
- Whether to upstream mobile-specific endpoints to Hermes Agent.
- Whether RuntimeHub becomes the multi-instance management layer.

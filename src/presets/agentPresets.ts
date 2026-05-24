export type AgentPreset = {
  id: string;
  title: string;
  subtitle: string;
  prompt: string;
};

export const AGENT_PRESETS: AgentPreset[] = [
  {
    id: 'claude-code-implementation',
    title: 'Claude Code implementation',
    subtitle: 'Ask Hermes to delegate a focused coding task to Claude Code.',
    prompt: `Goal:
Use Claude Code to implement the next smallest safe change in the current repository.

Context:
- Work in the relevant project directory.
- Keep changes focused and production-safe.
- Do not expose secrets or API keys.

Required workflow:
1. Inspect git status and relevant files.
2. Write or identify a failing verification if practical.
3. Implement the smallest safe change.
4. Run tests/build/typecheck.
5. Report files changed, commands run, and remaining risks.

Completion criteria:
- Verification passes or blockers are reported clearly.
- No unrelated rewrites or formatting churn.`,
  },
  {
    id: 'codex-implementation',
    title: 'Codex implementation',
    subtitle: 'Ask Hermes to delegate a bounded repo task to Codex CLI.',
    prompt: `Goal:
Use Codex CLI for a bounded implementation task in the target repository.

Scope:
- Make only the changes required for the requested outcome.
- Do not commit or push unless explicitly asked.

Verification commands:
- Run the project typecheck/lint/build/test commands that apply.

Report back:
- Summary of changes
- Commands run and pass/fail status
- Any blockers or follow-up tasks`,
  },
  {
    id: 'opencode-implementation',
    title: 'OpenCode implementation',
    subtitle: 'Ask Hermes to delegate a small autonomous implementation to OpenCode.',
    prompt: `Goal:
Use OpenCode to complete a small, well-scoped implementation task.

Constraints:
- Read the existing code before editing.
- Avoid broad architecture changes.
- Keep user-facing behavior clear and testable.

Required workflow:
1. Inspect current repository state.
2. Implement the smallest useful change.
3. Run verification.
4. Report changed files, test results, and risks.`,
  },
];

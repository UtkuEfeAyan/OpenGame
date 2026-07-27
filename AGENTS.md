# AGENTS.md

## Project

OpenGame — agentic framework for end-to-end web game creation from a prompt. Forked from qwen-code (itself based on Gemini CLI). Adds Game Skill (Template Skill + Debug Skill), asset generation tools, and OpenGame-Bench evaluation.

## Commands

```bash
npm run build              # Build all workspaces (required after core/tool changes)
npm run test               # Unit tests (vitest, all workspaces in parallel)
npm run lint               # ESLint (TS/TSX only in packages/*/src)
npm run format             # Prettier --write
npm run typecheck          # tsc --noEmit across workspaces
npm run preflight          # clean + ci + format + lint:ci + build + typecheck + test:ci
npm run test:e2e           # Integration tests (no sandbox, needs API keys)
npm run bundle             # esbuild → dist/cli.js (runs in `prepare`)
```

Inside `agent-test/`:
```bash
npm run test               # Full agent pipeline test (tsx, not vitest)
npm run test -- marvel     # Run a specific test case
```

## Monorepo layout

| Path | Purpose |
|---|---|
| `packages/cli` | Ink/React TUI, commands, non-interactive (headless) mode |
| `packages/core` | Agent runtime, tools, skills, services, config |
| `packages/sdk-typescript` | TypeScript SDK for programmatic use |
| `packages/test-utils` | Shared test helpers |
| `agent-test/` | Agent testing suite: templates, prompts, test cases. **Not linted** (vendored fixtures) |
| `integration-tests/` | E2E tests with own vitest config |
| `docs-site/` | Next.js docs site (relaxed ESLint rules) |
| `scripts/` | Build, lint, sandbox, telemetry scripts |

## Critical workflows

- **After changing `packages/core/src/tools/`**: must `npm run build` before `agent-test/` can use new/modified tools.
- **Tool registration**: tools are registered in `packages/core/src/config/config.ts`.
- **Build is required before running**: `npm start` runs from `dist/`, not `src/`.

## Environment

- Node.js >=20 (dev: ~20.19.0). ESM only (`"type": "module"`).
- Settings dir: `~/.qwen/settings.json` (legacy name from qwen-code, will migrate to `.opengame`).
- Main LLM: `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL`.
- Asset providers (independent): `OPENGAME_IMAGE_*`, `OPENGAME_VIDEO_*`, `OPENGAME_AUDIO_*`, `OPENGAME_REASONING_*`.
- `CUSTOM_BIN_DIR` — path to dir with external tool binaries (e.g. `ffmpeg`) if not on `PATH`.
- Headless mode: `opengame -p "<prompt>" --yolo` (auto-elevates to `auto-edit`; `--yolo` also enables shell commands).
- See `.env.example` for full reference.

## Code conventions

- `verbatimModuleSyntax: true` — use `import type` for type-only imports.
- No default exports (`import/no-default-export: warn`).
- `import/no-internal-modules` enforced — cross-package deep imports blocked except allow-list.
- `import/no-relative-packages: error` — no relative paths between workspace packages.
- `curly: multi-line` — braces required for multi-line blocks.
- Throw `new Error(...)`, never string literals.
- No `require()` — ES imports only.
- Unused vars: prefix with `_` to suppress.
- `agent-test/` is excluded from linting entirely.

## Testing

- vitest 4.1.10, projects: `packages/cli`, `packages/core`, `packages/sdk-typescript`, `integration-tests`, `scripts`.
- Test files: `*.test.ts` / `*.test.tsx`.
- Single package: `npm run test --workspace=packages/core` (or `cli`, `sdk-typescript`).
- Single file: `npx vitest run packages/core/src/tools/foo.test.ts`.
- CLI tests use `@testing-library/react` + `ink-testing-library`.
- HTTP mocking: MSW (`msw`).
- Integration tests need real API keys (`OPENAI_API_KEY` etc.).
- `agent-test/` uses `tsx` directly, not vitest.

## CI

- Lint job: ESLint + actionlint + shellcheck + yamllint + Prettier + sensitive-keywords.
- Test matrix: macOS/Ubuntu/Windows × Node 20/22/24.
- E2E job: Linux (sandbox:none + sandbox:docker) + macOS.
- Pre-commit hook: `lint-staged` (prettier + eslint --fix on staged files).

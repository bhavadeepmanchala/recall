# Contributing to Recall

Thanks for helping. Recall is small on purpose, so a good contribution is a clean, tested one.

## How to contribute

1. Pick an issue and comment on it so it can be assigned to you. Please don't start unassigned work.
2. Fork the repo and create a branch: `feat/short-name` or `fix/short-name`.
3. Set the project up using the README. Use your own Supabase project, or `VITE_DATA_SOURCE=mock`.
4. Make the change. Keep it focused on the one issue.
5. Run `npm run lint` and `npm test` inside `app/`. Both must pass.
6. Open a pull request using the template, link the issue, and add a screenshot or short clip for UI changes.

## Rules

- TypeScript strict mode. No `any` without a comment saying why.
- Scheduling logic lives in `app/src/lib/scheduler.ts` and must stay a pure function with tests.
- UI changes follow [docs/UI_DESIGN.md](docs/UI_DESIGN.md). Don't add colours, fonts or animation libraries without discussing it first.
- Never commit secrets, `.env` files or real user data.
- Don't copy problem statements or editorial text from other sites. Sheets contain titles, links, topic and difficulty only. Credit the sheet's author in the sheet file.
- Add or update tests for behaviour changes.

## Review

The maintainer reviews pull requests, usually on weekends. Every merge is approved by a person. Expect feedback; it's normal.

## Behaviour

Be kind, assume good intent, and keep feedback about the code.

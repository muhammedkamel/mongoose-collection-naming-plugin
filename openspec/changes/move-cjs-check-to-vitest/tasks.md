# Tasks

## 1. Move the check to Vitest

- [ ] 1.1 Add `test/dist/cjs.spec.ts` as written in `design.md`. Verify that `npm run build && npm run test:dist -- --reporter=default` passes and shows 4 tests for `cjs.spec.ts`, and that `npm run lint` and `npm run typecheck` pass.
- [ ] 1.2 Confirm that the new file catches a broken build. In a temporary copy of the repository, so that the real `dist/` is never edited, make each change below on its own, run `npm run test:dist` without rebuilding, and restore the file before the next one. Verify that every run exits non-zero and names `cjs.spec.ts` as the failed file. Do not judge by the test count: when `require()` itself fails, the summary still shows the 2 tests of `dist.spec.ts` as passed. The changes are:
  - remove the `exports.toCollectionName` line from `dist/index.cjs`;
  - remove the `exports.toKebabCase` line from `dist/index.cjs`;
  - throw an error on the first line of `dist/index.cjs`;
  - replace `require('mongoose')` with `{ default: require('mongoose') }` in `dist/index.cjs`;
  - replace `require('pluralize')` with `{ default: require('pluralize') }` in `dist/index.cjs`;
  - point `exports["."].require.default` in `package.json` to a missing file;
  - point `exports["."].require.default` in `package.json` to `./dist/index.js`.
- [ ] 1.3 In `package.json`, remove the `verify:cjs` script and `npm run verify:cjs &&` from `verify:build`. In `AGENTS.md`, remove `+ CJS smoke` from the `npm run verify` line. Verify that `grep -n "verify:cjs\|CJS smoke" package.json AGENTS.md` prints nothing and that `git diff package.json` shows only these two script changes.

## 2. Integration checks

- [ ] 2.1 Run `npm run verify` and verify that it passes.
- [ ] 2.2 Run `openspec validate --all --strict` and verify that it passes.

## Workflow follow-up

- Commit as `test`, which has no changelog section in `.release-please-config.json`.
- On the pull request, confirm that all 12 `verify` legs pass, since they run the new file on every supported Node.js and Mongoose combination.
- Archive this change after merge, with maintainer approval.

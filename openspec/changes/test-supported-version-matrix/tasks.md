# Tasks

## 1. Cover connection registration and separator names

- [ ] 1.1 Add `test/integration/connection.spec.ts` covering registration on a connection: default convention (`BlogPost` → `blogPosts`, `user_profile` → `userProfiles`), kebab-case (`BlogPost` → `blog-posts`), an explicit `collection` (`My_Items`), and one schema shared by two connections that both register the plugin (`BlogPost` → `blogPosts` on both). Use new connections and a new schema in each test. Assert each model's `collection.name`. Keep it separate from `index.spec.ts`, whose global registrations would interfere with the connection's convention. Verify with `npm test -- test/integration/connection.spec.ts`.
- [ ] 1.2 Add a test to `test/integration/index.spec.ts` that registers the plugin globally without options and expects `user_profile` to use `userProfiles`. Verify with `npm test -- test/integration/index.spec.ts`.
- [ ] 1.3 Update the four "global only" statements in `README.md` (Usage, the "designed for global use only" section, the "Per-Schema Usage Not Supported" item, and Troubleshooting) and the `@remarks` in `lib/index.ts`. Also reword the lines that rule out registering on several connections: the Quick Start tip, "should be applied **only once**", and "apply it once at startup" in Troubleshooting and the TSDoc. Say that global registration is recommended; that registering on connections is supported when they all use one convention; that global and connection registration must not be combined; that a schema already used on a connection without the plugin may miss the convention, and that `schema.clone()` avoids this; that only the default Mongoose instance is supported, because registering on a separate one (`new mongoose.Mongoose()`) changes names on the default instance instead; and that per-schema registration stays unsupported. Verify that `grep -niE "global use only|global only|only once|plugin \*\*once\*\*|apply it once at startup" README.md lib/index.ts` prints nothing, that `grep -n "new mongoose.Mongoose()" README.md lib/index.ts` finds the limit in both files, and that `npm run lint` passes.
- [ ] 1.4 Correct the two comments in `README.md` that say a later registration affects all models ("affects ALL models globally" and "ALL models will now use snake_case, not just new ones"). It affects only models defined after it; earlier models keep their names. Verify that `grep -n "ALL models" README.md` prints nothing.

## 2. Test the support matrix in CI

- [ ] 2.1 In `.github/workflows/ci.yml`, give the `verify` job `fail-fast: false`, `node-version: [22, 24, 26]`, and `mongoose: [6, 7, 8, 9]`, and name it `verify (Node ${{ matrix.node-version }}, Mongoose ${{ matrix.mongoose }})`. Verify that `git diff .github/workflows/ci.yml` shows all four settings and no change to `permissions`.
- [ ] 2.2 After `npm ci`, add a step that runs `npm install --no-save mongoose@${{ matrix.mongoose }}`, then a step that prints `require('mongoose').version` and exits non-zero if its major differs from `matrix.mongoose`. Both go before `npm run verify:build`. Verify the check locally with the lockfile's Mongoose 8 installed: it exits 0 for `8` and non-zero for `9`.
- [ ] 2.3 Update the documents that describe CI: `README.md` Requirements (Node.js 22, 24, and 26; latest Mongoose 6, 7, 8, and 9), `AGENTS.md` (the "CI runs it on Node 22 and 24" sentence: lint runs once, `verify:build` runs on every combination; the `npm run verify` line, which gains the type check; and a new `npm run typecheck` line in the command list, which says to run `npm run build` first), and `CONTEXT.md` (the Verify entry, which gains the type check, and the "Engines warn-only" entry; releases run on Node.js 24). Leave the declared ranges unchanged. Verify that `grep -n "22 and 24\|enforce Node 22" README.md AGENTS.md CONTEXT.md` prints nothing and that `grep -n "npm run typecheck" AGENTS.md` finds the new line.
- [ ] 2.4 In `.github/workflows/ci.yml`, set `MONGOMS_DISABLE_POSTINSTALL: "1"` in the `lint` job's `env`, and not on `verify`. Verify that `MONGOMS_DISABLE_POSTINSTALL=1 node node_modules/mongodb-memory-server/postinstall.js` reports that the postinstall was skipped, and that the diff sets the variable on `lint` only.
- [ ] 2.5 In `package.json`, add the script `"typecheck": "tsc --noEmit"` and call it in `verify:build` right after `npm run build`. Verify that `npm run verify:build` passes, then that it exits non-zero with a temporary type error in `lib/index.ts`. Remove the error afterwards.
- [ ] 2.6 In `.github/workflows/ci.yml`, add a `ci-result` job with `needs: [lint, verify]` and `if: ${{ always() }}` that exits non-zero unless both results are `success`. Remove `paths-ignore` and the `edited` type from `pull_request` only. Verify by reading the diff that the job has no extra permissions, that both results are checked, that `pull_request` keeps `opened`, `reopened`, and `synchronize`, and that the `push` trigger is unchanged.

## 3. Group Mongoose updates in Dependabot

- [ ] 3.1 In `.github/dependabot.yml`, remove `mongoose` from the `dependencies` group and add a `mongoose` group with `patterns: ["mongoose"]`, `update-types: ["patch", "minor"]`, and no `dependency-type`. Keep the semver-major `ignore`. Verify by reading the diff that `mongoose` appears in one group only and the `ignore` entry is unchanged.

## 4. Integration checks

- [ ] 4.1 For each major in 6, 7, 8, and 9, run `npm install --no-save mongoose@<major> && npm run verify:build`. Verify that all four pass, then run `npm ci` and verify that `node -p "require('mongoose').version"` prints the version in `package-lock.json`.
- [ ] 4.2 After the `npm ci` in 4.1, run `npm run verify` and verify that it passes and that `git status --short` shows no change to `package-lock.json`. Verify that `git diff package.json` shows only the script changes from 2.5.
- [ ] 4.3 Run `openspec validate test-supported-version-matrix --strict` and verify that it passes.

## Workflow follow-up

- Merge as `docs`, so that release-please proposes a patch release and npm shows the corrected README. `feat` would propose a minor release, and `test` and `ci` have no section in `.release-please-config.json`. Confirm that the release pull request proposes a patch.
- On the pull request, confirm that 12 `verify` legs run, that each prints the Mongoose major in its name, and that `ci-result` passes.
- After merge, the maintainer makes `ci-result` a required status check on `master` in the GitHub branch protection settings.
- After merge, confirm that the next weekly Dependabot run puts Mongoose updates in the `mongoose` group and opens no semver-major update.
- Archive this change before starting `narrow-supported-version-matrix`, which modifies the `runtime-support` spec it creates, or `support-separate-mongoose-instances`, which extends its `collection-naming` spec.

# Tasks

## 1. Publish the build that was tested

- [x] 1.1 In `package.json`, change the end of `verify:build` to `npm pack --dry-run --ignore-scripts`. Keep `prepublishOnly` and `prepack`. Verify that `npm run verify:build` passes and that its output contains `rollup -c` once and no `prepack`.

## 2. Split the publish job

- [x] 2.1 In `.github/workflows/release.yml`, add a `sha` output to the `release` job from `steps.release.outputs.sha`, and replace the `publish` job with a `build` job that has `needs: release`, the existing `release_created` condition, and `permissions: contents: read` only. Its first step fails unless the `sha` output, passed through `env`, equals `$GITHUB_SHA`. The other steps are checkout, Node.js 24 with `package-manager-cache: false`, `npm ci`, `npm run verify`, `npm pack --ignore-scripts`, and `actions/upload-artifact@v7` with `name: npm-package`, `path: "*.tgz"`, and `if-no-files-found: error`. Verify by reading the diff that the job has no `id-token`, that the `release` job changes only by the `sha` output, and that the workflow-level `permissions` are unchanged. Run the commit check locally and verify that it passes for equal values and fails for different and empty ones.
- [x] 2.2 Add a `publish` job that has `needs: build` and `permissions: id-token: write` only. Its steps are Node.js 24 with `package-manager-cache: false` and the npm `registry-url`, `actions/download-artifact@v8` with `name: npm-package` and `path: package`, and `npm stage publish ./package/*.tgz`. Add a comment that says no checkout, install, or project script belongs there, and that a maintainer approves the staged package. Verify by parsing the file as YAML that `publish` is the only job with `id-token`, that its only `run` command is the staging command, and that it uses no `actions/checkout`.
- [x] 2.3 In `AGENTS.md`, under "Security guardrails", add that the release job with `id-token: write` must not check out the repository, install dependencies, or run project scripts, and must use `npm stage publish`, never `npm publish`. Verify that `grep -n "id-token" AGENTS.md` finds it.

## 3. Integration checks

- [x] 3.1 In a scratch copy outside the repository, set an unpublished version, run the `build` commands from 2.1, and move the tarball into an empty directory's `package/` folder. From that directory, run `npm stage publish ./package/*.tgz --dry-run` without npm credentials. Verify that it passes with public access and runs no project script, and that the `dist` files in the tarball are identical to the ones `verify` tested. Then verify that the same command fails with no tarball in `package/` and with two.
- [x] 3.2 Run `npm run verify` in the repository. Verify that it passes and that `git status --short` lists only `.github/workflows/release.yml`, `package.json`, `AGENTS.md`, and this change's files.
- [x] 3.3 Run `openspec validate isolate-npm-publish --strict` and verify that it passes.

## Workflow follow-up

- Merge this as `ci(release)`, before release pull request #130 (2.1.1). That release has no library changes, so it is a low-cost first run of the new workflow.
- Before merging #130, confirm that the `release` run from this merge passes with `build` and `publish` skipped, and that #130 still proposes 2.1.1.
- Before merging #130, turn off direct `npm publish` for the trusted publisher on npm. Confirm that it allows `npm stage publish`, and that the account that will approve has 2FA. Otherwise the release exists on GitHub but cannot be staged or approved.
- After merging #130, confirm that `build` and `publish` both pass and that the `publish` log shows no install or project script.
- Before approving, review the staged version: its version number, its files, and that its shasum equals the one `npm pack` printed in the `build` log. Confirm that npm does not serve the version yet.
- Approve it on npmjs.com or with `npm stage approve <stage-id>`.
- Confirm that no npm token is stored in the repository's secrets.
- Confirm on npm that the new version lists GitHub Actions as its publisher and the maintainer as its approver, that it has provenance, and that `npm audit signatures` passes in a project that installs it.
- Archive this change only after that release is live and direct publishing is off.

All of these were done on 2026-12-27. 2.1.1 was staged by the new workflow, approved by a maintainer, and published with provenance. Its shasum matches the one in the `build` log.

Not tested end to end:

- A failed check skips `publish` through `needs`.
- A rejected identity has no stored token to fall back to.
- npm keeps a rejected version offline, and refuses direct publishing now that it is turned off.
- A release tagged at another commit is only tested locally, through the comparison command in 2.1.

# Tasks

## 1. Check the preconditions

- [ ] 1.1 Confirm that `test-supported-version-matrix` is archived. Verify that `openspec/specs/runtime-support/spec.md` exists and that the `verify` matrix in `.github/workflows/ci.yml` lists Mongoose 6, 7, 8, and 9. Stop if either is missing.
- [ ] 1.2 Confirm on the Mongoose version support page (https://mongoosejs.com/docs/version-support.html) that Mongoose 6 has reached end of life and that 7, 8, and 9 have not. Verify that today is on or after the published Mongoose 6 date, which was 2027-02-01 when this was written. Stop if it is not.

## 2. Narrow the peer range

- [ ] 2.1 Change `peerDependencies.mongoose` in `package.json` to `^7.0.0 || ^8.0.0 || ^9.0.0`. Verify that `node -p "require('./package.json').peerDependencies.mongoose"` prints that range.
- [ ] 2.2 Run `npm install --package-lock-only --ignore-scripts` to update the lockfile's root entry. Verify that `git diff package-lock.json` changes only the peer range and removes unused entries such as `@types/semver`, with no version changes, and that `npm ci` succeeds.
- [ ] 2.3 Update `README.md`: set the Mongoose requirement to 7.x, 8.x, or 9.x, and add an "Upgrading from Mongoose 6" note under "Requirements". The note says to upgrade Mongoose first or stay on the current major of this package, and that the upgrade does not rename collections. Verify that `grep -n "Mongoose >= 6" README.md` prints nothing and the note is present.
- [ ] 2.4 Update the supported runtimes line in `AGENTS.md` from Mongoose `>=6` to `^7 || ^8 || ^9`. Verify with `grep -n "Supported runtimes" -A 1 AGENTS.md`.
- [ ] 2.5 Run `npm pack`, then install the tarball with npm in temporary projects that already depend on Mongoose 6, 7, 8, and 9. Verify that Mongoose 6 fails with `ERESOLVE` and that the other three succeed.

## 3. Remove Mongoose 6 from CI

- [ ] 3.1 Set the `verify` matrix in `.github/workflows/ci.yml` to `mongoose: [7, 8, 9]`, and remove Mongoose 6 from the CI descriptions in `README.md`, `AGENTS.md`, and `CONTEXT.md`. Verify that `git diff .github/workflows/ci.yml` changes only that line and that `grep -n "Mongoose 6" README.md AGENTS.md CONTEXT.md` prints only the upgrade note.
- [ ] 3.2 Update the comments in `test/` that describe Mongoose 6, so that they describe only the supported majors. Change no test. Verify that `grep -rn "Mongoose 6" test` prints nothing and that `npm test` passes.

## 4. Integration checks

- [ ] 4.1 For each major in 7, 8, and 9, run `npm install --no-save mongoose@<major> && npm run verify:build`. Verify that all three pass, then run `npm ci` and verify that `node -p "require('mongoose').version"` prints the version in `package-lock.json`.
- [ ] 4.2 After the `npm ci` in 4.1, run `npm run verify` and verify that it passes.
- [ ] 4.3 Run `openspec validate --all --strict` and verify that it passes.

## Workflow follow-up

- On the pull request, confirm that 9 `verify` legs run and that none uses Mongoose 6.
- Release this in the same major release as `reject-invalid-plugin-input`. Merge both as breaking changes before merging the release-please pull request.
- Confirm that release-please proposes one major release and that its notes mention both dropping Mongoose 6 and the plugin rejecting invalid input.
- Archive this change after the release, with maintainer approval.

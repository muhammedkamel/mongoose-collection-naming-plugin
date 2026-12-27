# Design

## Context

See `proposal.md` for motivation. Constraints that shape the approach:

- `npm ci` installs the Mongoose 8 release in `package-lock.json`, so testing another
  major needs an extra install step.
- `mongodb-memory-server` 11.3.0 downloads MongoDB 8.2.6 by default.
- `mongodb-memory-server` downloads MongoDB (about 129 MB) in a postinstall script, so
  every job that runs `npm ci` downloads it, including `lint`, which does not use it.
- The plugin sets a converter on the shared Mongoose instance. Global registrations
  in a test file stay active for the rest of that file.
- Lint already runs once, in its own CI job. `verify` runs `npm run verify:build`,
  which excludes lint.
- `verify:build` does not fail on type errors: Rollup reports them as warnings and
  Vitest does not check types.
- Branch protection on `master` requires no status checks, so a failing leg does not
  block a merge.

The approach was tried locally before this was written:

| Check | Versions | MongoDB | Result |
| --- | --- | --- | --- |
| `npm run verify:build` and `tsc --noEmit`, with trial connection tests | Node.js 22, 24, 26 × latest Mongoose 6, 7, 8, 9 | 8.0.32 | 12 of 12 passed |
| Source tests, with trial connection tests | Node.js 24 × latest Mongoose 6, 7, 8, 9 | 8.2.6 | 4 of 4 passed |
| Integration tests, with trial connection tests | Node.js 24 × Mongoose 6.0.0, 7.0.0, 8.0.0, 9.0.0 | 8.0.32 | 4 of 4 passed |

## Goals / Non-Goals

**Goals:**
- Test every supported combination without extra lockfiles or package aliases.
- Make it impossible for a leg to pass on the wrong Mongoose major.

**Non-Goals:**
- Testing every minor release, or the `x.0.0` floor of each major, in CI.
- Isolating conventions between connections.

## Decisions

**Test all 12 combinations.** The suite is small, and a full matrix needs no
explanation of what was left out.
*Alternative:* test Mongoose 6 and 7 on one Node.js line only. It saves four legs but
leaves supported combinations untested.

**Install the target major after `npm ci`.** Each leg runs
`npm install --no-save mongoose@<major>`, which leaves the committed lockfile alone.
*Alternative:* npm aliases such as `mongoose7`. The library imports `mongoose`, so
aliases would also need module remapping.

**Check the installed major, not just log it.** A log line does not stop a leg from
testing the wrong version. The check compares `require('mongoose').version` with the
matrix value and exits non-zero on a mismatch.

**Set `fail-fast: false`.** By default GitHub cancels the remaining legs after the
first failure, which hides whether a problem affects one major or all of them.

**Type-check inside `verify:build`.** A `typecheck` script runs `tsc --noEmit` after the
build, because `test/dist` imports `dist/`. Every leg, local run, and release then checks
types against the installed Mongoose major.
*Alternative:* a separate CI step. It would leave local runs and releases unchecked.

**Report one overall result.** A `ci-result` job needs `lint` and `verify` and fails
unless both succeed. It uses `if: always()`, because GitHub treats a skipped required
check as passed. The maintainer can then require that one check. `pull_request` loses its
`paths-ignore`, because a required check that never starts blocks the pull request.
*Alternative:* require the 12 legs by name. The list would need an update on every
matrix change.

**Do not run CI on `edited`.** Editing a pull request's title or description cancels the
current run and starts all 14 jobs again, and no job reads either field. `edited` also
fires when the base branch changes, so a pull request retargeted to `master` needs a
push or a reopen to start CI.

**Do not pin MongoDB.** Mongoose 6 to 9 pass on the default 8.2.6 binary.

**Do not cache the MongoDB binary.** In the last three successful CI runs (2026-12-21),
a whole `verify` leg took 20–34 seconds. `npm ci`, which includes the download, took
6–20 seconds of that. Restoring a cache also means downloading and unpacking a large
file, so it would save little.
*Alternative:* `actions/cache` with `MONGOMS_DOWNLOAD_DIR` set to a directory outside
`node_modules`, which `npm ci` deletes. Use this if downloads become unreliable.

**Skip the MongoDB download in `lint`.** Setting `MONGOMS_DISABLE_POSTINSTALL: "1"` on
that job removes a download it never uses.

**Put connection tests in their own file.** A global registration overrides one made
on a connection when the schema is new. `index.spec.ts` registers the plugin globally in
almost every test, so connection tests there would get the wrong convention. Vitest
isolates test files.

**Give Mongoose a Dependabot group without `dependency-type`.** Mongoose is a
devDependency and a peer dependency, so the `dependencies` group, which is limited to
production dependencies, never matches it.
Minor and patch updates are allowed; the existing semver-major `ignore` stays.

**Keep the Mongoose devDependency at `^8.9.3`.** It only sets the default for local
and release builds.

## Global-state behavior

Runtime code does not change. This is the existing behavior. The last five points were
observed in local trials on the latest Mongoose 6, 7, 8, and 9:

- **Application order:** the plugin must be registered before models are defined.
  Models defined earlier keep their names.
- **Repeated application:** for global registration, the last one wins.
- **Explicit `collection`:** always kept.
- **Global and connection registration together:** the result depends on the schema. The
  global convention wins for a new schema. The connection's wins for a schema that a
  global model already used.
- **Several connections:** the converter is shared. A connection without the plugin
  uses whichever convention was applied last.
- **Schema already used on a connection without the plugin:** Mongoose applies connection
  plugins once per schema, so a connection with the plugin skips it. The model gets the
  convention only if another model already applied it. Passing `schema.clone()` avoids
  this.
- **Schema shared by connections with the plugin:** works when they use one convention.
- **Separate Mongoose instance (`new mongoose.Mongoose()`):** not supported. The plugin
  always sets the converter on the default instance, so registering it on another one
  changes names on the default instance instead.
  `support-separate-mongoose-instances` proposes support.

The spec does not guarantee the results of combining both registration levels, of
connections without the plugin, or of separate instances. These are limitations to
document. The documents say not to combine global and connection registration, rather
than promise which one wins.

## Compatibility

Existing users see no difference: naming, exports, and declared ranges stay the same.
No collection is renamed. Users who adopt the plugin or change convention must still
rename existing MongoDB collections themselves, which is a manual step that affects data.

`README.md` and TSDoc change from "global use only" to "global use recommended", with
connection registration supported within the limits above.

## Risks / Trade-offs

- [`verify` grows from 2 legs to 12, each downloading MongoDB] → Legs run in parallel
  and the download takes seconds. Add the cache described above if downloads become
  slow or unreliable.
- [A new Mongoose release breaks a leg without a change here] → The leg names its
  Mongoose major, and the version check prints the exact release.
- [The declared ranges are wider than CI: `>=6.0.0` includes older minors and future
  majors, and `>=22` includes non-LTS Node.js] → README states what CI tests.
  `narrow-supported-version-matrix` closes the range to future majors.
- [Documenting connection registration makes it something users can rely on] → The
  requirement is limited to the default Mongoose instance, one convention, no global
  registration, and schemas not already used on a connection without the plugin.
- [The overall result blocks merges only once it is a required check] → The maintainer
  sets that in GitHub after merge. It is listed in the workflow follow-up.

## Migration Plan

No consumer action. To roll back, revert the workflow, Dependabot, test, and
documentation changes.

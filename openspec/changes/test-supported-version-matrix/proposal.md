# Proposal

## Why

`peerDependencies.mongoose` accepts every Mongoose release from 6.0.0, but CI
tests only the version in the lockfile (Mongoose 8), on Node.js 22 and 24.
Mongoose 6, 7, and 9 are accepted and untested. Registering the plugin on a
single connection is also untested, although applications use it that way.

Upstream still maintains all four majors, so the declared range should be tested
as it stands before anything is removed from it.

## What Changes

- Run the CI `verify` job on Node.js 22, 24, and 26 with Mongoose 6, 7, 8, and 9
  (12 legs). A leg fails if the wrong Mongoose major is installed.
- Add a type check to `verify:build`, which passes today even with a type error.
- Add one CI job that reports the overall result, so that it can be made a required
  check. Today a failing leg does not block a merge.
- Skip the unused MongoDB download in the CI `lint` job.
- Stop restarting CI when only a pull request's title or description is edited.
- Add integration tests for registering the plugin on a connection, and for
  `user_profile` under the default convention.
- Document connection-level registration and its limits in `README.md` and TSDoc.
  Both currently say the plugin is for global use only.
- Correct `README.md` where it says that a second registration renames models that are
  already defined.
- Give Mongoose its own Dependabot group for minor and patch updates. It is listed
  in the `dependencies` group today, which is limited to production dependencies. It is
  a devDependency, so that entry never matches.
- Update the documents that describe the CI matrix.

The peer range stays `>=6.0.0`. Nothing is dropped.

## Capabilities

### New Capabilities
- `runtime-support`: The Node.js and Mongoose versions the package supports, how
  they are verified, and when a version may be added or dropped.
- `collection-naming`: The collection names the plugin registers. This change
  covers only registration on a single connection.

### Modified Capabilities
<!-- None: no capability specs exist yet. -->

## Impact

- `.github/workflows/ci.yml`: `verify` matrix, Mongoose install, version check, `lint`
  environment, `ci-result` job, and `pull_request` triggers.
- `package.json`: `typecheck` script, called by `verify:build`.
- `.github/dependabot.yml`: Mongoose group.
- `test/integration/`: one new spec file and one new test.
- `README.md`, `AGENTS.md`, `CONTEXT.md`, and TSDoc in `lib/index.ts`.
- `narrow-supported-version-matrix` and `support-separate-mongoose-instances` build on
  this change and must follow it.

**Semver impact: patch.** Tests, CI, and documentation change; runtime code and the
declared ranges do not.

**Public API symbols:** none added, changed, or removed. The TSDoc of
`MongooseCollectionNamingPlugin` changes.

**Out of scope:** changing `peerDependencies` or `engines`; dropping any Mongoose
or Node.js version; changing pluralization, case conversion, or the plugin's global
behavior; supporting different conventions in one process; supporting Mongoose
instances other than the default one, which `support-separate-mongoose-instances`
covers; raising the Mongoose devDependency.

# Proposal

## Why

Mongoose 6 reaches its upstream end of life on 2027-02-01. After that date the
package should stop declaring support for it. The current range, `>=6.0.0`, also
accepts future majors such as Mongoose 10 before anyone has tested them.

Mongoose 7, 8, and 9 are still maintained upstream, so they stay supported.

## What Changes

- **BREAKING**: Change `peerDependencies.mongoose` from `>=6.0.0` to
  `^7.0.0 || ^8.0.0 || ^9.0.0`. This drops Mongoose 6 and stops accepting untested
  majors.
- Remove Mongoose 6 from the CI `verify` matrix, leaving 9 legs: Node.js 22, 24,
  and 26 with Mongoose 7, 8, and 9.
- Add an upgrade note for Mongoose 6 users to `README.md`, and update the documents
  that state the supported range.

**Do not merge before 2027-02-01.** `test-supported-version-matrix` must be merged
and archived first: it creates the CI matrix and the spec that this change modifies.

**Release this together with `reject-invalid-plugin-input`**, in the same major release.
That change makes the plugin reject invalid input, which is also breaking. Users then get
one breaking release instead of two.

## Capabilities

### New Capabilities
<!-- None. -->

### Modified Capabilities
- `runtime-support`: The declared Mongoose range drops Mongoose 6 and excludes majors
  that have not been verified.

## Impact

- `package.json` and the root entry in `package-lock.json`: Mongoose peer range.
- `.github/workflows/ci.yml`: `mongoose` matrix values.
- `README.md`, `AGENTS.md`, and `CONTEXT.md`: supported versions and upgrade note.
- Applications on Mongoose 6 must upgrade Mongoose before taking the next major
  release, or stay on the current one.

**Semver impact: major.** Projects on Mongoose 6 can no longer install the package
without a peer dependency conflict.

**Public API symbols:** none added, changed, or removed.
`MongooseCollectionNamingPlugin`, `NamingConvention`, `toCamelCase`, `toSnakeCase`,
`toKebabCase`, and `toPascalCase` keep their signatures and behavior.

**Out of scope:** dropping Mongoose 7 or any Node.js version; changing
`engines.node`; raising the Mongoose devDependency; changing naming, pluralization,
or registration behavior; Dependabot and test coverage, which
`test-supported-version-matrix` handles; tooling to rename MongoDB collections.

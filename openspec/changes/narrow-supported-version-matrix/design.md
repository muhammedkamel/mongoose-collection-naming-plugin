# Design

## Context

See `proposal.md` for motivation. This change starts from the state left by
`test-supported-version-matrix`: CI tests Mongoose 6, 7, 8, and 9 on Node.js 22, 24,
and 26, and `openspec/specs/runtime-support/spec.md` exists.

Upstream support status, from https://mongoosejs.com/docs/version-support.html on
2026-12-26:

| Mongoose | Status | End of life |
| --- | --- | --- |
| 6 | Limited maintenance | 2027-02-01 |
| 7 | Legacy, security patches | 2027-11-01 |
| 8 | Prior version, selected fixes and features | None published |
| 9 | Current | None published |

## Goals / Non-Goals

**Goals:**
- Declare only Mongoose majors that upstream maintains and CI tests.
- Give Mongoose 6 users a clear conflict at install time and an upgrade path.

**Non-Goals:**
- Blocking Mongoose 6 at runtime. The peer range is the only enforcement.

## Decisions

**Drop only Mongoose 6.** The support policy keeps a major until its upstream end of
life. Mongoose 7 has not reached it, and the test suite passes on it.
*Alternative:* `^8.0.0 || ^9.0.0`. It would break Mongoose 7 users nine months early
and save only three CI legs.

**List each major instead of using `>=7.0.0`.** An open range would accept Mongoose 10
on release day, before it is tested. The cost is a small release for each new major.

**Wait until 2027-02-01.** Merging earlier would drop a major that upstream still
maintains, which the lifecycle requirement forbids.

**Update the lockfile's root entry.** `package-lock.json` records the package's own
peer range. `npm ci` accepts the old value, but the next `npm install` would rewrite
it in an unrelated change. A trial refresh changed that entry and removed an unused
`@types/semver` entry; no installed version changed.

**Keep the Mongoose devDependency at `^8.9.3`.** It is inside the new range, and CI
installs the target major in each leg.

## Global-state behavior

This change does not affect it. The plugin must still be registered before models are
defined, the last global registration still wins, and an explicit `collection` is
still kept.

## Compatibility

- **Mongoose 7, 8, or 9:** no difference.
- **Mongoose 6 with npm:** the install stops with `ERESOLVE`. Users can upgrade
  Mongoose, or stay on the current major of this package, which still accepts
  Mongoose 6. `--legacy-peer-deps` and `--force` bypass the check, but that
  combination is unsupported. Other package managers may only warn.
- **Mongoose 10 and later:** outside the range until a later release adds them.
- **Existing collections:** nothing is renamed. Naming is the same on Mongoose 6 and
  7, so upgrading Mongoose does not by itself require renaming collections. Renaming
  existing MongoDB collections is always a manual step that affects data.

A trial install of the new range with npm failed with `ERESOLVE` on Mongoose 6 and
succeeded on 7.0.0, 8.0.0, 9.0.0, and the latest 7, 8, and 9.

## Risks / Trade-offs

- [Some users are still on Mongoose 6] → Major release, upgrade note in `README.md`,
  and the current major stays available on npm.
- [Upstream moves the end-of-life date] → The first task checks it again before any
  edit.
- [The declared ranges are wider than CI: the `7.0.0`, `8.0.0`, and `9.0.0` floors and
  non-LTS Node.js versions are not in the matrix] → The floors passed a local trial,
  and README states what CI tests.
- [Mongoose 7 and Node.js 22 both reach end of life in 2027] → Each needs its own
  change and major release. They can share one release if the dates suit.

## Migration Plan

1. Archive `test-supported-version-matrix`.
2. Release any pending non-breaking changes, so that Mongoose 6 users get them.
3. On or after 2027-02-01, merge this change and `reject-invalid-plugin-input`, both
   marked as breaking, so that release-please proposes a major release. Merge
   `reject-invalid-plugin-input` first, because task 3.2 updates a test comment that it adds.
4. Merge the release-please pull request only after both are in, so that they share one
   major release.
5. To roll back, restore the `>=6.0.0` range and the Mongoose 6 CI legs in a new
   release. No data is affected.

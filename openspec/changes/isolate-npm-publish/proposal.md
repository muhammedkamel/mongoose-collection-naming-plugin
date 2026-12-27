# Proposal

## Why

The `publish` job in `release.yml` can request the identity that npm accepts for
publishing, and the same job installs and runs every dev dependency. One compromised
dev dependency could use that identity to publish any version of this package.

This change does not stop a compromised dependency from altering the package during the
build. It stops that dependency from publishing on its own.

Releases have used trusted publishing since 2.1.0, so the job can now be split without
changing two things at once.

## What Changes

- Split the `publish` job in `.github/workflows/release.yml`:
  - `build` installs, verifies, and packs the package. It cannot request the publishing
    identity, and it fails if the release was tagged at a different commit.
  - `publish` downloads the packed tarball and publishes it. It has no checkout, install,
    or project scripts.
- Publish the same `dist/` that was tested. Today `npm pack --dry-run` at the end of
  `verify:build` rebuilds `dist/` after the tests, and `npm publish` rebuilds it again.
- Record the rule in `AGENTS.md`, so that a later workflow edit does not undo it.

## Capabilities

### New Capabilities
- `release-publishing`: How a release reaches npm: what must pass first, which files are
  published, and what may run with permission to publish.

### Modified Capabilities
<!-- None. -->

## Impact

- `.github/workflows/release.yml`: the `publish` job becomes `build` and `publish`, and
  the `release` job gets a `sha` output.
- `package.json`: `verify:build` runs `npm pack --dry-run --ignore-scripts`.
- `AGENTS.md`: one security guardrail.

**Semver impact: patch.** Only the release workflow, a development script, and
contributor documentation change. The published files and declared ranges do not.

**Public API symbols:** none added, changed, or removed.

**Out of scope:** stopping a compromised dependency from altering the package before it
is packed; the `release` job's token and permissions; the trusted publisher settings on npm,
including adding a GitHub environment; pinning actions to commit SHAs; the CI workflow.

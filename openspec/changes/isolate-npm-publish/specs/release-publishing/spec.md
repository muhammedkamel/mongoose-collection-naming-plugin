# Spec Delta

## Purpose

Defines how a release reaches npm: what must pass first, which files are published, and
what may run with permission to publish, so that consumers can trust the published package.

## ADDED Requirements

### Requirement: Publishing identity isolated from dependency code
Any release job that can request the npm publishing identity SHALL NOT check out the
repository, install dependencies, or run project scripts. Any release job that does one
of these SHALL NOT be able to request that identity.

#### Scenario: Dependency code runs during a release
- **WHEN** a release installs dependencies and runs the project's checks
- **THEN** the job doing so has no permission to request the publishing identity

#### Scenario: Package is published
- **WHEN** a release job publishes to npm
- **THEN** that job has run no project script and installed no project dependency

### Requirement: Verification before publishing
A release SHALL be published only after lint, source tests, build, type check, and
built-package tests pass on the released commit. The released commit is the one the
release tag points to.

#### Scenario: Verification passes
- **WHEN** every check passes on the released commit
- **THEN** the package is published to npm

#### Scenario: Verification fails
- **WHEN** any check fails on the released commit
- **THEN** nothing is published to npm

#### Scenario: Release tagged at another commit
- **WHEN** the release tag points to a commit other than the one the workflow is running on
- **THEN** the release fails before dependencies are installed, and nothing is published to npm

### Requirement: Published files are the tested files
The published package SHALL contain the build output that the built-package tests ran
against. It SHALL NOT be rebuilt after those tests.

#### Scenario: Package is packed
- **WHEN** the package is packed for a release
- **THEN** its `dist` files are the ones the built-package tests ran against

#### Scenario: Package is handed over for publishing
- **WHEN** the packed package is passed to the job that publishes it
- **THEN** that job publishes it unchanged

#### Scenario: Unexpected number of packages
- **WHEN** the publishing job receives no package or more than one
- **THEN** the job fails and nothing is published

### Requirement: Publishing only for a created release
The release workflow SHALL build and publish the package only when the same run created
a release.

#### Scenario: Push without a release
- **WHEN** a push to the default branch does not create a release
- **THEN** no package is built or published

#### Scenario: Release created
- **WHEN** a push to the default branch creates a release tagged at that push's commit, and every check passes
- **THEN** that version is published to npm

### Requirement: Trusted publishing with provenance
Releases SHALL be published through npm trusted publishing, without a stored npm token,
and SHALL carry a provenance attestation.

#### Scenario: Published release
- **WHEN** a release is published
- **THEN** npm lists GitHub Actions as its publisher and shows provenance that links to the source commit and workflow run

#### Scenario: Identity rejected
- **WHEN** npm does not accept the workflow's publishing identity
- **THEN** the publish fails, and no stored token is used instead

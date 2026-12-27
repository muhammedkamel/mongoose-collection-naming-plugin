# release-publishing Specification

## Purpose

Defines how a release reaches npm: what must pass first, which files are published, what
may run with permission to publish, and who approves it, so that consumers can trust the
published package.

## Requirements

### Requirement: Publishing identity isolated from dependency code
Any release job that can request the npm publishing identity SHALL NOT check out the
repository, install dependencies, or run project scripts. Any release job that does one
of these SHALL NOT be able to request that identity.

#### Scenario: Dependency code runs during a release
- **WHEN** a release installs dependencies and runs the project's checks
- **THEN** the job doing so has no permission to request the publishing identity

#### Scenario: Package is submitted to npm
- **WHEN** a release job submits a package to npm
- **THEN** that job has run no project script and installed no project dependency

### Requirement: Verification before publishing
A release SHALL be submitted to npm only after lint, source tests, build, type check, and
built-package tests pass on the released commit. The released commit is the one the
release tag points to.

#### Scenario: Verification passes
- **WHEN** every check passes on the released commit
- **THEN** the package is staged on npm for approval

#### Scenario: Verification fails
- **WHEN** any check fails on the released commit
- **THEN** nothing is submitted to npm

#### Scenario: Release tagged at another commit
- **WHEN** the release tag points to a commit other than the one the workflow is running on
- **THEN** the release fails before dependencies are installed, and nothing is submitted to npm

### Requirement: Published files are the tested files
The published package SHALL contain the build output that the built-package tests ran
against. It SHALL NOT be rebuilt after those tests.

#### Scenario: Package is packed
- **WHEN** the package is packed for a release
- **THEN** its `dist` files are the ones the built-package tests ran against

#### Scenario: Package is handed over for publishing
- **WHEN** the packed package is passed to the job that submits it to npm
- **THEN** that job submits it unchanged

#### Scenario: Unexpected number of packages
- **WHEN** the publishing job receives no package or more than one
- **THEN** the job fails and nothing is submitted to npm

### Requirement: Maintainer approval before a release goes live
The release workflow SHALL stage a release on npm and SHALL NOT publish it directly. A
staged version SHALL become public only after a maintainer approves it with two-factor
authentication. The npm trusted publisher SHALL allow staging only.

#### Scenario: Release waits for approval
- **WHEN** the workflow has staged a version that no maintainer has approved
- **THEN** the version cannot be installed from npm

#### Scenario: Release approved
- **WHEN** a maintainer approves the staged version with two-factor authentication
- **THEN** that version is published to npm

#### Scenario: Release rejected
- **WHEN** a maintainer rejects the staged version
- **THEN** that version is not published to npm

#### Scenario: Workflow publishes directly
- **WHEN** a workflow uses the trusted publisher to publish without staging
- **THEN** npm refuses it and nothing is published

### Requirement: Staging only for a created release
The release workflow SHALL build and stage the package only when the same run created
a release.

#### Scenario: Push without a release
- **WHEN** a push to the default branch does not create a release
- **THEN** no package is built or staged

#### Scenario: Release created
- **WHEN** a push to the default branch creates a release tagged at that push's commit, and every check passes
- **THEN** that version is staged on npm for approval

### Requirement: Trusted publishing with provenance
Releases SHALL be submitted through npm trusted publishing, without a stored npm token,
and SHALL carry a provenance attestation when published.

#### Scenario: Published release
- **WHEN** a release is published
- **THEN** npm lists GitHub Actions as its publisher and shows provenance that links to the source commit and workflow run

#### Scenario: Identity rejected
- **WHEN** npm does not accept the workflow's publishing identity
- **THEN** the submission fails, and no stored token is used instead

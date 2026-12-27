# runtime-support Specification

## Purpose

Defines which Node.js and Mongoose versions the package supports, how that support
is verified, and when a version may be added or dropped, so consumers can rely on
the declared ranges.

## Requirements

### Requirement: Supported Mongoose range
The package SHALL declare `>=6.0.0` as its Mongoose peer dependency range. The
supported majors are Mongoose 6, 7, 8, and 9.

#### Scenario: Supported Mongoose major
- **WHEN** the package is installed with npm's default peer resolution in a project using Mongoose 6.x, 7.x, 8.x, or 9.x
- **THEN** the install completes without a peer dependency conflict

#### Scenario: Unsupported Mongoose major
- **WHEN** the package is installed with npm's default peer resolution in a project using Mongoose 5.x
- **THEN** npm stops the install with an `ERESOLVE` peer dependency conflict

#### Scenario: Newer Mongoose major
- **WHEN** a project uses a Mongoose major newer than 9
- **THEN** the declared range accepts it, but the combination is not supported until it is verified

### Requirement: Supported Node.js lines
The package SHALL support the Node.js 22, 24, and 26 LTS lines and declare `>=22`
in `engines.node`.

#### Scenario: Supported Node.js line
- **WHEN** the package runs on Node.js 22, 24, or 26 with a supported Mongoose major
- **THEN** the source tests, build, type check, and built-package tests pass

#### Scenario: Unsupported Node.js line
- **WHEN** the package is installed with npm's default settings on a Node.js version below 22
- **THEN** npm warns about the unsupported engine and does not block the install

### Requirement: Verified support matrix
CI SHALL run the source tests, build, type check, and built-package tests for every
combination of supported Node.js line and supported Mongoose major, on pull requests
and on the default branch. Each combination uses the latest release of its Mongoose
major. CI SHALL also report one overall result that succeeds only when lint and every
combination succeed.

#### Scenario: Matrix coverage
- **WHEN** CI runs for a pull request or the default branch
- **THEN** each supported Node.js line is verified with each supported Mongoose major

#### Scenario: Wrong Mongoose major installed
- **WHEN** the installed Mongoose major differs from the one a combination targets
- **THEN** that combination fails before its tests run

#### Scenario: One combination fails
- **WHEN** one combination fails
- **THEN** the other combinations still run and report their own results, and the overall result fails

#### Scenario: Type error with one Mongoose major
- **WHEN** the package or its tests do not type-check against the Mongoose major a combination targets
- **THEN** that combination fails

### Requirement: New Mongoose majors require explicit support
A new Mongoose major SHALL become supported only when a reviewed change adds it to
the verified support matrix. Automated version updates SHALL NOT propose one.

#### Scenario: New Mongoose major released
- **WHEN** upstream releases a new Mongoose major
- **THEN** automated version updates do not open an update to it

### Requirement: Mongoose support lifecycle
The package SHALL support a Mongoose major until its upstream end-of-life date, and
SHALL drop one only in a major release.

#### Scenario: Major still maintained upstream
- **WHEN** a supported Mongoose major has not reached its upstream end-of-life date
- **THEN** it stays in the declared range and in the verified support matrix

#### Scenario: Major reaches end of life
- **WHEN** a supported Mongoose major reaches its upstream end-of-life date
- **THEN** it may be dropped, and only in a major release of the package

### Requirement: Node.js support lifecycle
The package SHALL support a Node.js LTS line until its upstream end-of-life date, and
SHALL drop one only in a major release. A new line SHALL become supported only when a
reviewed change adds it to the verified support matrix.

#### Scenario: Line still maintained upstream
- **WHEN** a supported Node.js line has not reached its upstream end-of-life date
- **THEN** it stays in the declared range and in the verified support matrix

#### Scenario: Line reaches end of life
- **WHEN** a supported Node.js line reaches its upstream end-of-life date
- **THEN** it may be dropped, and only in a major release of the package

#### Scenario: New Node.js line released
- **WHEN** a Node.js line newer than 26 is released
- **THEN** the declared range accepts it, but it is not supported until it is verified

### Requirement: Consistent naming across supported versions
When registered globally on the default Mongoose instance, the plugin SHALL give the
same collection name for the same non-empty model name, convention, and schema options
on every supported Node.js and Mongoose combination.

#### Scenario: Default convention
- **WHEN** the plugin is registered without options and the model `BlogPost` is defined
- **THEN** its collection is `blogPosts`

#### Scenario: Explicit collection override
- **WHEN** the plugin is registered and a schema sets `collection` to `my_custom_users`
- **THEN** the collection is `my_custom_users`

#### Scenario: Model name with separators
- **WHEN** the plugin is registered without options and the model `user_profile` is defined
- **THEN** its collection is `userProfiles`

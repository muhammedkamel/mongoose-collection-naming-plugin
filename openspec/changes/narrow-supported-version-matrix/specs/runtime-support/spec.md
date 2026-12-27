# Spec Delta

## MODIFIED Requirements

### Requirement: Supported Mongoose range
The package SHALL declare `^7.0.0 || ^8.0.0 || ^9.0.0` as its Mongoose peer
dependency range. The supported majors are Mongoose 7, 8, and 9.

#### Scenario: Supported Mongoose major
- **WHEN** the package is installed with npm's default peer resolution in a project using Mongoose 7.x, 8.x, or 9.x
- **THEN** the install completes without a peer dependency conflict

#### Scenario: Unsupported Mongoose major
- **WHEN** the package is installed with npm's default peer resolution in a project using Mongoose 6.x or older
- **THEN** npm stops the install with an `ERESOLVE` peer dependency conflict

#### Scenario: Newer Mongoose major
- **WHEN** a project uses a Mongoose major newer than 9
- **THEN** that version is outside the declared range and is not supported

### Requirement: New Mongoose majors require explicit support
A new Mongoose major SHALL become supported only when a reviewed change adds it to
both the verified support matrix and the declared peer dependency range. Automated
version updates SHALL NOT propose one.

#### Scenario: New Mongoose major released
- **WHEN** upstream releases a new Mongoose major
- **THEN** automated version updates do not open an update to it

#### Scenario: New Mongoose major not yet added
- **WHEN** a new Mongoose major has not been added to the verified support matrix
- **THEN** the declared peer dependency range does not include it

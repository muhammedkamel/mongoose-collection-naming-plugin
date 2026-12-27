# Proposal

## Why

The plugin always changes the default Mongoose instance, even when it is registered on
another one. An application that uses `new mongoose.Mongoose()` therefore gets
Mongoose's own names on that instance, and the default instance changes instead.

`test-supported-version-matrix` documents this as a limit. This change removes it.

## What Changes

- Add an optional `mongoose` option that selects the Mongoose instance the convention
  applies to:

  ```typescript
  const instance = new mongoose.Mongoose();

  instance.plugin(MongooseCollectionNamingPlugin, {
    namingConvention: NamingConvention.KebabCase,
    mongoose: instance,
  });
  ```

- Support a different convention on each instance.
- Keep today's behavior when the option is omitted.
- Replace the "default instance only" limit in `README.md` and TSDoc with usage and
  upgrade notes.

## Capabilities

### New Capabilities
<!-- None. -->

### Modified Capabilities
- `collection-naming`: Adds requirements for registering the plugin on a selected
  Mongoose instance. Existing requirements do not change.

## Impact

- `lib/index.ts`: plugin options and TSDoc.
- `test/integration/`: one new spec file.
- `README.md`: usage, API reference, and upgrade note.
- No new dependency.
- `test-supported-version-matrix` must be merged and archived first. It creates the
  `collection-naming` spec, the version matrix, and the wording that this change
  replaces. This change does not depend on `narrow-supported-version-matrix`.

**Semver impact: minor.** The option is new and optional. Code that does not pass it
behaves as before.

**Public API symbols:** `MongooseCollectionNamingPlugin` gains the optional `mongoose`
option. No symbol is added or removed.

**Out of scope:** detecting the instance automatically; different conventions on
connections of one instance; per-schema registration; sharing one already used schema
between instances; guaranteed support for separately installed copies of Mongoose;
tooling to rename MongoDB collections.

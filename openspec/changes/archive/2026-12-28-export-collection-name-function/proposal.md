# Proposal

## Why

The naming logic is only available by registering the plugin, which changes the naming
setting of a whole Mongoose instance. A shared library that wants the convention only on
its own connections therefore also changes names on other connections, depending on which
models are defined first ([#137](https://github.com/muhammedkamel/mongoose-collection-naming-plugin/issues/137)).

## What Changes

- Export `toCollectionName(name, namingConvention?)`. It returns the name the plugin would
  produce, except for `system.profile` and `system.indexes`, which Mongoose keeps unchanged
  when the plugin is used. It has no side effects.
- Throw a `TypeError` when the name is empty, is not a string, or converts to an empty
  string, or when the convention is unknown. The plugin still uses camelCase for an unknown
  convention.
- Document passing the result as the schema's `collection` option:

  ```typescript
  const schema = new mongoose.Schema(
    { name: String },
    { collection: toCollectionName('DriverProfile', NamingConvention.KebabCase) },
  );

  libConnection.model('DriverProfile', schema); // → driver-profiles
  ```

  Issue #137 suggests the collection argument of `connection.model()` instead. That
  argument also skips Mongoose's check for an existing model; see `design.md`.
- Add a note for libraries that move from the plugin to the function, because names on
  other connections can change.
- Keep the plugin's behavior as it is.

## Capabilities

### New Capabilities
- `name-conversion`: Computing a collection name from a model name and a convention,
  without registering the plugin.

### Modified Capabilities
<!-- None. The requirements of `collection-naming` do not change. -->

## Impact

- `lib/index.ts`: the new export, which shares its naming logic with the plugin, and TSDoc.
- `test/integration/` and `test/dist/`: new tests.
- `package.json`: the `verify:cjs` script also checks the new export.
- `README.md`: usage, API reference, and migration note.
- No new dependency.
- Independent of `narrow-supported-version-matrix`.

**Semver impact: minor.** It adds one export. Existing code behaves as before.

**Public API symbols:** `toCollectionName` is added. None is changed or removed.

**Out of scope:** making the plugin reject an unknown convention, which is planned for a
later major release; a helper that defines models or changes schemas; different conventions
on connections of one instance through the plugin; changes to pluralization, acronym
handling, or the existing case converters; tooling to rename MongoDB collections.

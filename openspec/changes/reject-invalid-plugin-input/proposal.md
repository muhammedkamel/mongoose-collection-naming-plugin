# Proposal

## Why

`toCollectionName` throws for an unknown convention and for a name that converts to an
empty string. The plugin accepts both without an error: `'kebab-case'` instead of
`'KebabCase'` gives `blogPosts`, and a model named with a single non-breaking space gets
the collection `""`. A mistake therefore decides where data is stored, and nobody is told.

The `export-collection-name-function` change left the plugin as it was, because throwing
can stop applications that run today. That needs a major release.

## What Changes

- **BREAKING**: The plugin throws a `TypeError` when it has to name a model and
  `namingConvention` is neither `undefined` nor a `NamingConvention` value. Today it uses
  camelCase. Models with an explicit `collection` are not affected.
- **BREAKING**: The plugin throws a `TypeError` when a model name converts to an empty
  string and the schema sets no `collection`. Today the model gets an empty collection
  name.
- Add an upgrade note that says how to keep the current collections.

**Release this in the next major release, together with
`narrow-supported-version-matrix`.** That change must not merge before 2027-02-01, so this
one must not either. Users then get one breaking release instead of two.

## Capabilities

### New Capabilities
<!-- None. -->

### Modified Capabilities
- `collection-naming`: The plugin rejects an unknown convention and a model name that
  converts to an empty string. The existing scenario for an empty model name on a selected
  instance now compares with the default instance with the plugin registered.
- `name-conversion`: The comparison with the plugin changes, because both now reject the
  same invalid input.

## Impact

- `lib/index.ts`: two checks in the naming function that the plugin sets, and TSDoc.
- `test/integration/`: new tests. The test that expects the camelCase fallback is replaced.
- `README.md`: API reference and upgrade note.
- No new dependency.
- Applications that pass an unknown convention fail when they define their first model
  without an explicit `collection`.

**Semver impact: major.** Applications that run today with an unknown convention stop
with an error.

**Public API symbols:** `MongooseCollectionNamingPlugin` changes behavior for invalid
input and keeps its signature. None is added or removed. `toCollectionName`,
`NamingConvention`, and the case converters do not change.

**Out of scope:** `system.profile` and `system.indexes`, which Mongoose keeps unchanged
with the plugin while `toCollectionName` converts them; misspelled option names; a
deprecation warning in a minor release; changes to `toCollectionName`, pluralization, or
the case converters; tooling to rename MongoDB collections; the supported Mongoose range,
which `narrow-supported-version-matrix` handles.

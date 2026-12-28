# Design

## Context

See `proposal.md` for the motivation.

- The plugin sets `pluralize` on a Mongoose instance to an internal function that
  pluralizes a name and converts its case. That function already has no side effects.
- Mongoose passes a plugin the schema and its options, but not the model name or the
  connection. A plugin therefore cannot set a name for one connection only.
- `connection.model()` uses its collection argument first, then the schema's `collection`,
  then the instance's `pluralize` setting.

Both ways to pass a name were tried in a scratch copy on Mongoose 6.13.15, 7.8.17,
8.24.15, and 9.13.7. The results were the same on all four:

| Check | Argument of `model()` | Schema `collection` option |
|---|---|---|
| Name on the connection | `driver-profiles` | Computed name kept |
| Same name and schema defined again | A new model | The existing model |
| Same name, different schema | No error | `OverwriteModelError` |
| Schema already sets `collection` | Overridden | Not applicable: one place sets the name |
| `useDb()` connection | Not tried | Computed name kept |
| Instance with its own global `pluralize` | Not tried | Computed name kept |

## Goals / Non-Goals

**Goals:**
- One implementation of the naming logic, shared by the function and the plugin.
- A documented usage that keeps Mongoose's own checks.

**Non-Goals:**
- Replacing the plugin. It stays the recommended way to name every model of an
  application.

## Decisions

**Export a function.** `toCollectionName(name, namingConvention?)` takes the convention as
a second argument, as proposed in #137, and defaults to camelCase like the plugin. It checks
its arguments and then calls the internal function that the plugin uses, so the naming logic
of the two cannot differ.
*Alternative: a separate Mongoose instance with the existing `mongoose` option.* It already
works and names models automatically, but only when the library creates its own connections.
The host's global plugins and settings do not apply to it. The README mentions it as the
choice for that case.
*Alternative: a helper that defines the model on a connection.* It would add public API and
types that must follow `connection.model()` across four majors.
*Alternative: a helper that sets `collection` on an existing schema.* It changes the
caller's schema. A schema used for two models would give the second one the first one's
collection.

**Document the schema option, not the argument.** With the argument, Mongoose skips its
check for an existing model, and a `collection` set in the schema is silently ignored. The
README and TSDoc show only the schema option and say why the argument is not recommended.

**Reject an empty or missing name.** Mongoose treats an empty `collection` as not set and
uses its own naming without an error (`blogposts` for `BlogPost` on all four majors). An
empty result would therefore hide a caller's mistake and send data to another collection.
The function throws a `TypeError` that names the argument, and `name` is required in its
type. The check is only in the exported function. The plugin does not run it, so its
behavior for an empty model name stays the same, including on Mongoose 6 and 7, which accept
one on an unopened connection.
A few non-empty names, such as a single non-breaking space, also convert to an empty string.
The function checks the converted result too, so it never returns one.
*Alternative: return an empty string, like the case converters.* The converters only format
text, while this result decides where data is stored.

**Reject an unknown convention.** The internal converter falls back to camelCase, so
`'kebab-case'` instead of `'KebabCase'` would silently give `blogPosts`. TypeScript rejects
such a value, but JavaScript callers get no warning. The function throws a `TypeError` that
names the argument when the value is not `undefined` and not a member of `NamingConvention`.
This includes `null`, as with the plugin's `mongoose` option. The check is only in the
exported function: the plugin keeps its fallback, because changing it could stop existing
applications or rename their collections.
*Alternative: use camelCase, like the plugin.* It would hide the mistake that the check for
an empty name is meant to prevent.

**Keep the function in `lib/index.ts`.** It needs `NamingConvention`, which is defined
there. Its tests go in a new `test/integration/collection-name.spec.ts`, because importing
`lib/index.ts` loads Mongoose.

## Global-state behavior

- **Application order:** computing a name reads and changes no setting, so order does not
  matter.
- **Repeated application:** the same input always gives the same result.
- **Explicit `collection`:** the computed name is an explicit `collection`, so it wins over
  the plugin and over the host's own `pluralize` setting.

## Compatibility

Existing users see no difference. The plugin gives the same names as before.

A library that replaces its plugin registration with the function can change names on
connections it does not own:

| Model on | With the plugin on the library's connection | After the change |
|---|---|---|
| The library's connection | `driver-profiles` | `driver-profiles` |
| Another connection, defined after the library's first model | `audit-entries` | `auditentries` |

The second model then reads and writes a different collection, which may be empty. Before
upgrading, the application must either set `collection` on the affected schemas to keep the
current names, or rename the MongoDB collections, which is a manual step that affects data.

## Risks / Trade-offs

- [The model name is written twice, in the schema option and in `model()`, and the two can
  differ] → Accepted. The README example uses the same name in both places.
- [A library forgets the function on one model, which then gets Mongoose's own name] →
  Accepted. Libraries that own their connections can use a separate instance instead.
- [One schema is used for models with different names, which then share a collection] → The
  TSDoc warns about it. Mongoose treats any explicit `collection` this way. Using the schema
  for the same model on several connections is fine.
- [A discriminator schema sets a computed `collection`] → Mongoose ignored it in a trial on
  all four majors and used the base model's collection. The TSDoc says to set it on the base
  schema only.
- [`system.profile` and `system.indexes`] → Mongoose keeps these two model names without
  calling the plugin, while the function converts them like any other name. Accepted: they
  are MongoDB system collections, not application models.

## Migration Plan

No action for existing users. Rolling back removes the export: callers must then write the
collection names themselves.

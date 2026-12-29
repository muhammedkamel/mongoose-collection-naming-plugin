# Design

## Context

See `proposal.md` for the motivation.

- Mongoose runs a global plugin once for each schema, when a model is first defined from
  it. Mongoose 6 to 9 all mark the schema as done before they run the plugins, so a plugin
  that throws does not run again for that schema or its clones.
- The plugin sets `pluralize` on a Mongoose instance. Mongoose calls that function only
  when neither the `model()` argument nor the schema sets a collection name.
- `toCollectionName` checks its own arguments and then calls the same internal converter
  as the plugin.

Both places for the convention check were tried in a scratch copy of the built package, on
Mongoose 6.13.15, 7.8.17, 8.24.15, and 9.13.7. The results were the same on all four:

| Case, with the convention `kebab-case` | Today | Check when the plugin runs | Check when a name is computed |
|---|---|---|---|
| Model `BlogPost` | `blogPosts` | `TypeError` | `TypeError` |
| Schema sets `collection` | Kept | `TypeError` | Kept |
| Error caught, same schema tried again | Not applicable | `blogposts`, no error | `TypeError` |
| Naming setting of the instance | Changed | Not changed | Changed |
| Later model on a connection of that instance without the plugin | `auditEntries` | `auditentries` | `TypeError` |

The empty name was tried on the default connection and on an unopened one:

| Model name | Mongoose | Today | With the new check |
|---|---|---|---|
| Empty | 6, 7 | Collection `""` | `TypeError` from the plugin |
| Empty | 8, 9 | `TypeError` from Mongoose | The same |
| Non-breaking space | 6, 7, 8, 9 | Collection `""` | `TypeError` from the plugin |

## Goals / Non-Goals

**Goals:**
- The plugin and `toCollectionName` reject the same conventions and the same names.
- An error message that says how to keep the current collections.
- The plugin never names a model with an unknown convention. This covers only the models
  that Mongoose asks the plugin to name. As today with a valid convention, it does not ask
  for a model with an explicit `collection`, for `system.profile` and `system.indexes`, or
  when the plugin never ran for the schema or changed another instance because the
  `mongoose` option was missing.

**Non-Goals:**
- The same error text from both. Each message names its own function and argument.

## Decisions

**Check the convention when a name is computed.** The check runs each time Mongoose asks
the plugin for a name, so it also throws when the model is defined again from the same
schema. Models with an explicit `collection` keep working, because the convention does not
affect them. `null` is rejected and `undefined` means camelCase, as in `toCollectionName`.
*Alternative: check when the plugin runs, like the `mongoose` option.* It leaves the
instance unchanged, but the plugin does not run again after an error. An application that
catches the error and continues, for example a request handler that defines its models,
would then silently use `blogposts`. That is worse than today, when it uses `blogPosts`
every time. It would also stop applications whose names are all explicit. The `mongoose`
option has to be checked there, because without a valid instance there is nowhere to set a
naming function.

**Check the empty result in the same place.** The plugin itself never receives the model
name. On Mongoose 8 and 9 an empty model name is rejected by Mongoose first, with its own
message.

**Keep the checks out of the converter that `toCollectionName` shares.** They belong to the
naming function that the plugin sets on the instance. Otherwise `toCollectionName` could
throw an error that names the plugin.

**Keep the messages of `toCollectionName`.** They are tested exactly and name that
function. The two can share the logic of a check, but not its message. The plugin uses:

- `` MongooseCollectionNamingPlugin: the `namingConvention` option must be a NamingConvention value. Earlier versions used CamelCase instead: pass NamingConvention.CamelCase to keep those collection names. ``
- `` MongooseCollectionNamingPlugin: the model name must convert to a non-empty collection name. Rename the model or set `collection` on its schema. ``

**No deprecation warning first.** The error appears when models are defined, which is
usually at startup, and explains the fix. A warning would need its own minor release and
would have to be limited to one per process, because the plugin runs for each schema.

**Leave `system.profile` and `system.indexes` alone.** Mongoose returns these names before
it calls the plugin, so only `toCollectionName` could change. The
`export-collection-name-function` change accepted the difference.

## Global-state behavior

- **Application order:** unchanged. The plugin must still be registered before models are
  defined.
- **Repeated application:** the last registration still wins. If it has an unknown
  convention, naming a model throws until a valid registration is applied again.
- **Explicit `collection`:** still wins over the convention, and prevents both errors.
- **Connections without the plugin:** they share the naming function of their instance, so
  their models also throw once the plugin has run with an unknown convention. Today they
  get camelCase names in the same case.

## Compatibility

Applications that pass a `NamingConvention` value, or none, see no difference, unless a
model name converts to an empty string.

| Application today | After the upgrade | To keep its collections |
|---|---|---|
| Unknown convention, on camelCase collections | `TypeError` at the first model without a `collection` | Pass `CamelCase` or remove the option |
| Unknown convention, every schema sets `collection` | No difference | Nothing to do |
| Model name that converts to an empty string | `TypeError` for that model | No usable collection to keep: rename the model or set `collection` |

Correcting `'kebab-case'` to `KebabCase` is not the way to keep the collections. It moves
the application from `blogPosts` to `blog-posts`, which may be empty. To switch, rename the
MongoDB collections first. That is a manual step that affects data.

## Risks / Trade-offs

- [A user corrects the spelling and the application reads empty collections] → The error
  message and the upgrade note both say to use `CamelCase` to keep the current names.
- [A shared library registers the plugin with an unknown convention on its own connection,
  and models of the host application also throw] → Accepted. Those models already get the
  library's naming today, and the error names the plugin and the option. The library author
  sees it with the first model.
- [An unknown convention stays unnoticed while every schema sets `collection`] → Accepted.
  It affects no name, and the first schema without a `collection` shows the error.
- [This change and `narrow-supported-version-matrix` both edit `README.md`] → They edit
  different notes. The second one to merge resolves any conflict.

## Migration Plan

1. Release any pending non-breaking changes first.
2. On or after 2027-02-01, merge this change and `narrow-supported-version-matrix`, both
   marked as breaking. Merge this change first, because task 3.2 of the other change updates
   a test comment that this one adds.
3. Merge the release-please pull request only after both are in, so that they share one
   major release.
4. If the date of the other change moves, this one waits for it.
5. To roll back, restore the camelCase fallback in a new release. No data is affected.

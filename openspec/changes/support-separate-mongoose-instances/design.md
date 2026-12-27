# Design

## Context

See `proposal.md` for the motivation.

- The plugin ends with a call to `mongoose.pluralize()` on the `mongoose` it imports.
  Mongoose passes a plugin the schema and its options, but not the instance or connection
  it was registered on.
- Every Mongoose instance has its own `pluralize` setting, shared by its connections.
- Mongoose applies global plugins once per schema and records that on the schema.
  `schema.clone()` copies the record.

The approach was tried in scratch copies on Mongoose 6.13.15, 7.8.17, 8.24.15, and
9.13.6 (Node.js 24):

| Check | Result |
|---|---|
| Existing source tests and the build with the new option | Pass on all four |
| Naming scenarios in the spec | Same names on all four |
| Type check of `mongoose: instance` and `mongoose` | Pass on all four |
| Empty model name | Empty collection name on 6 and 7, error on 8 and 9; same as the default instance |

## Goals / Non-Goals

**Goals:**
- One explicit option that works for global and connection registration.
- No change for code that does not use it.

**Non-Goals:**
- Working around Mongoose's once-per-schema rule.
- Different conventions on connections of one instance, which share one setting.

## Decisions

**Select the instance with an option.** The plugin calls `pluralize` on
`options.mongoose` when it is given, and on the imported `mongoose` otherwise.
*Alternative: detect it from `schema.base`.* That property is the instance whose `Schema`
class created the schema, not the one the plugin is registered on. The two differ when a
schema built with `mongoose.Schema` is used on another instance. It is also missing from
the public types, and using it would change names for existing users without an opt-in.
*Alternative: a separate setup function.* It would add a second way to register the
plugin. An option keeps `instance.plugin(...)` as the only one.

**Type the option by what it needs.** Its type is `Pick<mongoose.Mongoose, 'pluralize'>`,
the only member the plugin uses.
*Alternative:* the full `Mongoose` type. It would reject more values without making the
call safer.

**Do not validate the value.** TypeScript rejects a wrong type. In JavaScript, a value
without `pluralize` throws when the first model is defined.

**Use the instance directly in tests and examples.** `connection.base` works at runtime,
but Mongoose 6 and 7 do not declare it in their types, so it would fail the type check.

**Keep default-instance tests out of the new test file.** Mongoose has no public way to
remove a global plugin. `instance.spec.ts` therefore never registers the plugin on the
default instance, and tests that must do so go in `index.spec.ts`. This layout passed on
all four majors.
*Alternative: clear `mongoose.plugins`.* The property is not in Mongoose's types, so it
fails the type check.
*Alternative: reload Mongoose for each test.* `vi.resetModules()` returned the same
Mongoose object in a trial.

## Global-state behavior

- **Application order:** the plugin must be registered before models are defined. Models
  defined earlier on that instance keep their names.
- **Repeated application:** on one instance, the last global registration wins for models
  defined afterwards.
- **Explicit `collection`:** always kept.
- **Several instances:** each keeps its own convention.
- **Schema used on two instances:** the plugin is skipped on the second one, so its model
  may get Mongoose's own name. Cloning a schema that was already used does not help. Use a
  separate schema for each instance, or clone it before its first use.
- **Option and registration that disagree:** the convention goes to the selected instance,
  not the one the plugin is registered on. The documents say to pass the same instance.
- **Separately installed copy of Mongoose:** passing it as the option worked in a trial
  with two different majors. This is not guaranteed.

## Compatibility

Code that does not pass the option sees no difference.

Adding the option to an existing registration on a separate instance changes names in
two places:

| Models on | Without the option (kebab-case) | With the option |
|---|---|---|
| The separate instance | `blogposts` | `blog-posts` |
| The default instance | `blog-posts` | `blogposts`, unless the plugin is also registered there |

The application then reads and writes different collections, which may be empty. Before
adding the option, users must either rename their MongoDB collections, which is a manual
step that affects data, or set `collection` on the affected schemas to keep the current
names. To keep the convention on the default instance, they also register the plugin there.

## Risks / Trade-offs

- [Users add the option and lose sight of existing data] → The README upgrade note shows
  both name changes and how to keep the current names.
- [Users forget the option] → The behavior is the same as today. The README and TSDoc say
  the option is required for a separate instance.
- [A schema shared between instances silently misses the convention] → The README states
  the limit and shows cloning before first use.

## Migration Plan

No action for users who do not need the option. Rolling back a release that contains it
returns separate instances to today's behavior, so users who adopted it must set
`collection` explicitly first.

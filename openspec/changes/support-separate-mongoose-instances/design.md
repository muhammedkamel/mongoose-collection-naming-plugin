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
| Empty model name, connection not opened | Empty collection name on 6 and 7, error on 8 and 9; same as the default instance |
| Empty model name, connection opened (default instance) | Error on all four |
| Invalid option value with the runtime check | Registration succeeds, defining a model from an unused schema throws, on all four |

## Goals / Non-Goals

**Goals:**
- One explicit option that works for global and connection registration.
- No change for code that does not use it.

**Non-Goals:**
- Working around Mongoose's once-per-schema rule.
- Different conventions on connections of one instance, which share one setting. In a trial
  on all four majors, each connection that registered the plugin got its own convention, but
  a connection without the plugin got whichever convention ran last. This stays unsupported.
- Enforcing one convention per database. The plugin does not know which database a model
  uses.

## Decisions

**Select the instance with an option.** The plugin calls `pluralize` on
`options.mongoose` when it is given, and on the imported `mongoose` otherwise.
*Alternative: detect it from `schema.base`.* That property is the instance whose `Schema`
class created the schema, not the one the plugin is registered on. The two differ when a
schema built with `mongoose.Schema` is used on another instance. It is also missing from
the public types, and using it would change names for existing users without an opt-in.
*Alternative: a separate setup function.* It would add a second way to register the
plugin. An option keeps `instance.plugin(...)` as the only one.

**Type the option by what it needs.** Its type is
`Pick<mongoose.Mongoose, 'pluralize'> | undefined`. `pluralize` is the only member the
plugin uses. `undefined` is listed because `exactOptionalPropertyTypes` would otherwise
reject it in a direct call.
*Alternative:* the full `Mongoose` type. It would reject more values without making the
call safer.

**Validate the value at runtime.** Mongoose types the options of `instance.plugin()` and
`connection.plugin()` loosely, so TypeScript checks the option only in a direct call to
the plugin. `{ mongoose: connection }` compiles. The plugin therefore throws a `TypeError`
that names the `mongoose` option when the value is not `undefined` and has no `pluralize`
function. This includes `null`. The check runs before any setting changes. Mongoose calls
the plugin when a model is defined, so the error appears then and not at registration.
*Alternative: no check.* Passing a connection would fail with
`pluralize is not a function`, which does not point to the option.
*Alternative: `instanceof mongoose.Mongoose`.* It would reject a separately installed copy
of Mongoose.

**Use the instance directly in tests and examples.** `connection.base` works at runtime,
but Mongoose 6 and 7 do not declare it in their types, so it would fail the type check.

**Keep default-instance tests out of the new test file.** Mongoose has no public way to
remove a global plugin. `instance.spec.ts` therefore never registers the plugin on the
default instance, and tests that must do so go in `index.spec.ts`. This layout passed on
all four majors. The scenario that omits the option on a separate instance also belongs in
`instance.spec.ts`: in `index.spec.ts`, an earlier global registration would override the
name it checks. It changes the default instance's `pluralize` setting, so the file saves
that setting with `mongoose.pluralize()` and restores it after each test. This worked on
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
- **One convention per database:** this is the intended use. Instances or connections that
  use the same database must use the same convention. Databases that need different
  conventions need a separate instance each.
- **Schema used on two instances:** when the plugin is registered on the instances
  themselves, it is skipped on the second one, so its model may get Mongoose's own name.
  Cloning a schema that was already used does not help. Registration on connections did not
  show this in a trial, but that is not guaranteed. In both cases, use a separate schema
  for each instance, or clone it before its first use.
- **Invalid option value:** defining a model from a schema that has not been used yet
  throws, and no instance changes. When the plugin is registered on an instance, Mongoose
  marks the schema as processed even though the plugin threw. Code that catches the error
  and defines the model again from the same schema gets Mongoose's own name without an
  error. This is a known limit. Registration on a connection throws again.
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
- [Users misspell the option, for example `mongose`] → Accepted. It compiles, the runtime
  check cannot see it, and the default instance changes as if the option were omitted. The
  README and TSDoc warn about it.
- [Two instances with different conventions use the same database, which then has mixed
  names] → Accepted. The plugin cannot detect it. The README and TSDoc state the rule of one
  convention per database.
- [A schema shared between instances silently misses the convention] → The README states
  the limit and shows cloning before first use.

## Migration Plan

No action for users who do not need the option. Rolling back a release that contains it
returns to today's behavior: separate instances lose the convention, and it applies to the
default instance again (`blogposts` becomes `blog-posts` with kebab-case). Users who
adopted the option must first set `collection` explicitly on the affected schemas of both.

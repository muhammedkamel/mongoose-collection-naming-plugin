# Tasks

## 1. Check the preconditions

- [ ] 1.1 Confirm that `test-supported-version-matrix` is archived. Verify that `openspec/specs/collection-naming/spec.md` exists, that `package.json` has a `typecheck` script, and that `README.md` and `lib/index.ts` state the "default instance only" limit (`grep -n "new mongoose.Mongoose()" README.md lib/index.ts`). Stop if any is missing.

## 2. Add the `mongoose` option

- [ ] 2.1 Add one test for each scenario in `specs/collection-naming/spec.md`. Put the scenarios of "Default instance when none is selected" and the empty model name in `test/integration/index.spec.ts`, which already registers the plugin on the default instance. Put the rest in a new `test/integration/instance.spec.ts`, which must never register the plugin on the default instance, so nothing has to be reset. Create new instances with `new mongoose.Mongoose()` and new schemas in each test, and set `autoCreate` and `autoIndex` to `false` on the schemas so that no database is needed. For the empty model name, compare the outcome with the default instance instead of a fixed value. Do not use `connection.base`, which Mongoose 6 and 7 do not declare in their types. Verify with `npm test -- test/integration/instance.spec.ts test/integration/index.spec.ts` that the existing tests pass and that the tests that select a separate instance fail before 2.2, except those whose expected name does not depend on the option.
- [ ] 2.2 In `lib/index.ts`, add the optional `mongoose` option, typed `Pick<mongoose.Mongoose, 'pluralize'>`, and apply the converter to it, or to the imported `mongoose` when it is not given. Verify that `npm test`, `npm run build && npm run typecheck`, and `npm run lint` pass.
- [ ] 2.3 In the TSDoc in `lib/index.ts`, document the option with an example and replace the "default instance only" limit. Say that the option must be the instance the plugin is registered on, and that it is required for any instance other than the default. Verify that `npm run build` succeeds and `grep -n "mongoose?:" dist/index.d.ts` finds the option.
- [ ] 2.4 In `README.md`, replace the "default instance only" limit with a "Separate Mongoose instances" section that has examples for an instance and for one of its connections. Say that each instance needs its own schema, or a clone made before the schema is first used. Update the type signature and parameters in the API reference. Verify that each example gives the documented collection name when run against the built package.
- [ ] 2.5 In the `README.md` Migration Guide, add an upgrade note for applications that already register the plugin on a separate instance. Show both name changes from the Compatibility section of `design.md`, and how to keep the current names with `collection`. Verify that the note covers both the separate and the default instance.

## 3. Integration checks

- [ ] 3.1 For each Mongoose major in the CI matrix, run `npm install --no-save mongoose@<major> && npm run verify:build`. Verify that all pass, then run `npm ci` and verify that `node -p "require('mongoose').version"` prints the version in `package-lock.json`.
- [ ] 3.2 After the `npm ci` in 3.1, run `npm run verify` and verify that it passes.
- [ ] 3.3 Run `openspec validate --all --strict` and verify that it passes.

## Workflow follow-up

- Merge as `feat` so that release-please proposes a minor release.
- Archive this change after the release, with maintainer approval.

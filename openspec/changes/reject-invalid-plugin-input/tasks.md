# Tasks

## 1. Reject an unknown convention

- [x] 1.1 In `test/integration/instance.spec.ts`, replace the test "should fall back to camelCase for an unknown convention" with one test for each scenario of "Reject an unknown convention" in `specs/collection-naming/spec.md`. Use separate instances with the `mongoose` option, and new schemas in each test unless the scenario reuses one. Check that the error is a `TypeError` with the exact message from `design.md`. Verify that `npm test -- test/integration/instance.spec.ts` fails only in the scenarios that expect an error.
- [x] 1.2 In `lib/index.ts`, make the naming function that the plugin sets on the instance throw that error each time it is called, when `namingConvention` is neither `undefined` nor a `NamingConvention` value. Do not add the check to the converter that `toCollectionName` shares, or throw while the plugin runs. Remove the comment in `toCollectionName` that the plugin falls back to camelCase. Verify that `npm test` passes with no change to the existing tests in `test/integration/collection-name.spec.ts`.
- [x] 1.3 In the plugin's TSDoc, say that an unknown convention throws a `TypeError` when a model without an explicit `collection` is defined, also on connections of the instance without the plugin. Verify that `npm run lint` passes.
- [x] 1.4 In `README.md`, describe the error in the `namingConvention` row of the API reference. In the "Connections without the plugin" item under "Registering on Connections", say that their models also throw if the convention is unknown. Verify that the row says that models with an explicit `collection` are not affected, and that the item mentions the error.
- [x] 1.5 In `README.md`, add an upgrade note for the next major release: pass `CamelCase` or remove the option to keep the current collections, and rename the MongoDB collections before switching to another convention. Verify that the note shows both `blogPosts` and `blog-posts`, and that the names match the output of the built package after `npm run build`.

## 2. Reject a name that converts to an empty string

- [x] 2.1 In `test/integration/instance.spec.ts`, add one test for each scenario of "Reject a model name that converts to an empty string", with the non-breaking space tested in each convention. Use unopened connections. For the empty name check only that a `TypeError` is thrown, because Mongoose 8 and 9 use their own message. Verify that the tests for the non-breaking space fail before 2.2.
- [x] 2.2 In `lib/index.ts`, make the naming function from 1.2 also throw the message from `design.md` when the result is empty. Keep the message of `toCollectionName` for the same case. Verify that `npm test` passes, including the exact messages in `test/integration/collection-name.spec.ts`.
- [x] 2.3 In `test/integration/index.spec.ts`, correct the comment that says Mongoose 6 and 7 throw for an empty name only on an open connection, because the plugin now throws on both. Verify that the test below it passes unchanged.
- [x] 2.4 Describe the error in the plugin's TSDoc and add it to the upgrade note in `README.md`, with the fix: rename the model or set `collection`. Verify that `npm run lint` passes and that both places mention it.

## 3. Compare the plugin and the function

- [x] 3.1 In `test/integration/collection-name.spec.ts`, add the two new scenarios of "Same name as the plugin" in `specs/name-conversion/spec.md`, on separate instances. Verify that `npm test -- test/integration/collection-name.spec.ts` passes.

## 4. Integration checks

- [x] 4.1 For each Mongoose major in the CI matrix at that time, run `npm install --no-save mongoose@<major> && npm run verify:build`. Verify that all pass, then run `npm ci` and verify that `node -p "require('mongoose').version"` prints the version in `package-lock.json`.
- [x] 4.2 After the `npm ci` in 4.1, run `npm run verify` and verify that it passes.
- [x] 4.3 Run `openspec validate --all --strict` and verify that it passes.

## 5. Verification follow-up

- [x] 5.1 In the plugin's TSDoc, say that an unknown convention affects connections without the plugin only once the plugin has run. In the `namingConvention` row of `README.md`, say that a name given to `model()` also avoids the error. Verify that `npm run lint` passes.
- [x] 5.2 In `test/integration/instance.spec.ts`, test that a connection without the plugin also throws once the plugin has run with an unknown convention. Verify that the test fails with the version of `lib/index.ts` before this change.
- [x] 5.3 In `specs/collection-naming/spec.md`, modify "Registration on a selected Mongoose instance", so that the scenario for an empty model name compares with the default instance with the plugin registered. Verify that `openspec validate --all --strict` passes.
- [x] 5.4 Repeat the checks of 4.1 and 4.2 on the final code. For 4.1, separate copies of the repository can be used, one for each Mongoose major.

## Workflow follow-up

- **Do not merge before 2027-02-01.** Release this in the next major release, together with `narrow-supported-version-matrix`.
- Merge both as breaking changes before merging the release-please pull request. Confirm that it proposes one major release and that its notes mention both.
- Archive this change after the release, with maintainer approval.

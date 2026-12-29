# Proposal

## Why

The only check of the built CommonJS file is `verify:cjs`, a one-line script in
`package.json`. It is hard to read, is not linted or type-checked, stops at the first
failure, and needs a new condition for every export. It also misses real breakage: it
still passes when `toKebabCase` is missing from `dist/index.cjs`, or when the `require`
entry in `exports` points to the wrong file.

The check itself is needed, because `test/dist/dist.spec.ts` loads only the ESM build.

## What Changes

- Add `test/dist/cjs.spec.ts`, which loads the built package with `require()` and
  checks that:
  - `require()` resolves to the CommonJS file;
  - the CommonJS build exports the same names as the ESM build;
  - the exported enum and functions work;
  - the plugin names a collection on the default Mongoose instance.
- Remove the `verify:cjs` script and its step in `verify:build`. `test:dist` already
  runs there after the build and picks up the new file.
- Update the `npm run verify` and `test/dist/` descriptions in `AGENTS.md`.

## Capabilities

### New Capabilities
<!-- None. -->

### Modified Capabilities
<!-- None: `runtime-support` already requires the built-package tests to pass.
     `.openspec.yaml` sets `skip_specs: true`. -->

## Impact

- `test/dist/cjs.spec.ts`: new.
- `package.json`: `verify:cjs` removed, `verify:build` shortened.
- `AGENTS.md`: one line under "Commands" and one under "Layout".
- No new dependency.

**Semver impact: patch.** Only tests and tooling change, so this needs no release of its
own.

**Public API symbols:** none added, changed, or removed.

**Out of scope:** repeating the naming tests against the CommonJS build; dropping the
CommonJS build; changing `exports`, `engines`, or the Rollup configuration; changing the
CI workflow, whose inline script checks the installed Mongoose version; editing archived
changes that mention `verify:cjs`.

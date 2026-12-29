# Design

## Context

See `proposal.md` for the motivation. Rollup builds `dist/index.js` and
`dist/index.cjs` from the same source in one run. The naming logic in both files is the
same. They differ only in how they import `mongoose` and `pluralize`, and in how they
export names, including `NamingConvention`.

## Goals / Non-Goals

**Goals:**
- Fail when the CommonJS build differs from the ESM build in a way users would notice.
- Cover new exports without editing the check.

**Non-Goals:**
- Testing the naming rules again. The source tests cover them.

## Decisions

### Load the package by name

`createRequire(import.meta.url)('mongoose-collection-naming-plugin')` resolves through
the package's own `exports`, as it does for users. Loading `../../dist/index.cjs` by path
would pass even if `exports.require` pointed to a missing file.

The spec also checks that the resolved path ends in `index.cjs`. Current Node.js versions
can load an ES module with `require()`, which would hide an entry that points to
`index.js`. Node.js 22.11, which `engines` allows, fails there with `ERR_REQUIRE_ESM`.

### Compare export names with the ESM build

This replaces a list that someone has to remember to extend. A few explicit checks stay,
because the comparison cannot notice a name that is missing from both builds.

### Run the plugin once

Checking that the plugin is a function does not exercise its `mongoose` import. With that
import broken in `dist/index.cjs`, only a test that registers the plugin fails. The
`toCollectionName` check does the same for `pluralize`. Neither needs a database.

The plugin is registered globally on the default Mongoose instance, once, before the
model is defined. Vitest runs each spec file in isolation, so this does not affect
`dist.spec.ts`. Schemas that set an explicit `collection` behave as before, and the source
tests cover them.

### Alternatives considered

- **Keep `verify:cjs` and extend it:** the script gets longer and stays unlinted.
- **Run all source tests against both builds:** repeats identical logic for no added
  coverage.
- **Use a package linter such as `publint`:** adds a dev dependency and does not call the
  functions, so it could only complement this check.

### The spec file

```ts
import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import { createRequire } from 'node:module';
import * as esm from '../../dist/index.js';

// Load by package name, as consumers do, so that `exports` is checked too.
const packageName = 'mongoose-collection-naming-plugin';
const require = createRequire(import.meta.url);
const cjs = require(packageName) as typeof esm;

describe('CommonJS build', () => {
  it('should resolve require() to the CommonJS file', () => {
    expect(require.resolve(packageName)).toMatch(/index\.cjs$/);
  });

  it('should export the same names as the ESM build', () => {
    expect(new Set(Object.keys(cjs))).toEqual(new Set(Object.keys(esm)));
  });

  it('should export a working plugin, enum, and utilities', () => {
    expect(cjs.MongooseCollectionNamingPlugin).toBeTypeOf('function');
    expect(cjs.NamingConvention.SnakeCase).toBe('SnakeCase');
    expect(cjs.toSnakeCase('BlogPost')).toBe('blog_post');
    expect(
      cjs.toCollectionName('BlogPost', cjs.NamingConvention.SnakeCase),
    ).toBe('blog_posts');
  });

  it('should name collections on the default Mongoose instance', () => {
    mongoose.plugin(cjs.MongooseCollectionNamingPlugin, {
      namingConvention: cjs.NamingConvention.SnakeCase,
    });

    const BlogPost = mongoose.model('BlogPost', new mongoose.Schema({}));

    expect(BlogPost.collection.name).toBe('blog_posts');
  });
});
```

## Compatibility

Users observe no difference. The published files, exports, and collection names do not
change, so there is nothing to migrate and no MongoDB collection to rename.

## Risks / Trade-offs

- [A failed `require()` stops the file before any test runs] → Vitest still reports the
  load error and exits non-zero.
- [A name missing from both builds passes the comparison] → The explicit checks and the
  source tests cover the names they use.
- [`test:dist` tests an old `dist/` when run without a build] → Unchanged from today.
  `verify:build` always builds first.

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

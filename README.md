<h1 align="center">Mongoose Collection Naming Plugin</h1>
<p align="center">
  <b>A Mongoose plugin that gives all your MongoDB collections one naming convention.</b>
</p>

![CI](https://github.com/muhammedkamel/mongoose-collection-naming-plugin/actions/workflows/ci.yml/badge.svg)
[![npm version](https://badge.fury.io/js/mongoose-collection-naming-plugin.svg)](https://badge.fury.io/js/mongoose-collection-naming-plugin)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

By default, Mongoose stores the model `BlogPost` in a collection named `blogposts`. With this plugin, you choose the format: `blogPosts`, `blog_posts`, `blog-posts` or `BlogPosts`.

- Pluralizes model names, including irregular ones (`Person` → `people`)
- Keeps collection names that you set yourself
- Works with TypeScript, ES modules and CommonJS

## Installation

```sh
npm install mongoose-collection-naming-plugin
```

Mongoose is a peer dependency. See [Requirements](#requirements) for supported versions.

## Quick Start

Register the plugin once at startup, **before defining any models**:

```typescript
import mongoose from 'mongoose';
import { MongooseCollectionNamingPlugin, NamingConvention } from 'mongoose-collection-naming-plugin';

mongoose.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.SnakeCase,
});

const blogPostSchema = new mongoose.Schema({ title: String });
const BlogPost = mongoose.model('BlogPost', blogPostSchema); // → blog_posts
```

With CommonJS, use `require`:

```javascript
const mongoose = require('mongoose');
const { MongooseCollectionNamingPlugin, NamingConvention } = require('mongoose-collection-naming-plugin');
```

> **⚠️ Existing application?** The plugin changes the collection names your models use, but doesn't rename existing collections. Rename them before you start the application with the plugin, or set `collection` on a schema to keep its current name.

## Naming Conventions

| Model name         | `CamelCase` (default) | `SnakeCase`          | `KebabCase`          | `PascalCase`        |
| ------------------ | --------------------- | -------------------- | -------------------- | ------------------- |
| `User`             | `users`               | `users`              | `users`              | `Users`             |
| `BlogPost`         | `blogPosts`           | `blog_posts`         | `blog-posts`         | `BlogPosts`         |
| `user_profile`     | `userProfiles`        | `user_profiles`      | `user-profiles`      | `UserProfiles`      |
| `product-category` | `productCategories`   | `product_categories` | `product-categories` | `ProductCategories` |
| `Person`           | `people`              | `people`             | `people`             | `People`            |
| `APIKey`           | `aPIKeys`             | `a_p_i_keys`         | `a-p-i-keys`         | `APIKeys`           |

Each capital letter starts a new word, so for acronyms prefer model names like `ApiKey` (→ `api_keys`). Plurals come from the [pluralize](https://www.npmjs.com/package/pluralize) library.

## Rules

- **Register before defining models.** Models defined earlier keep their names.
- **Use one convention per Mongoose instance.** Its connections share the convention. If another database needs a different one, use a [separate instance](#separate-mongoose-instances).
- **Use one convention per database.** If several instances or connections use the same database, give them the same convention. The plugin doesn't check this.
- **Don't register it on individual schemas.** That would still change the whole instance.
- **An explicit name always wins.** Use one for any model that needs a different name:

  ```typescript
  const schema = new mongoose.Schema({ name: String }, { collection: 'my_custom_users' });
  ```

## API Reference

### `MongooseCollectionNamingPlugin`

Pass it to `mongoose.plugin()` with these options, both optional:

| Option             | Type                                   | Default                      | Description                                                                                                                                                                                                                |
| ------------------ | -------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `namingConvention` | `NamingConvention`                     | `NamingConvention.CamelCase` | The convention for collection names: `CamelCase`, `SnakeCase`, `KebabCase` or `PascalCase`. Any other value throws a `TypeError` when you define a model, unless the schema or the `model()` call sets the collection name |
| `mongoose`         | `Pick<mongoose.Mongoose, 'pluralize'>` | The default instance         | The Mongoose instance to change. Required for any [separate instance](#separate-mongoose-instances)                                                                                                                        |

### `toCollectionName`

`toCollectionName(name, namingConvention?)` returns the collection name for a model name, without registering the plugin or changing any Mongoose setting. The convention defaults to `CamelCase`. See [Naming models without the plugin](#naming-models-without-the-plugin) for usage.

```typescript
toCollectionName('BlogPost'); // → blogPosts
toCollectionName('BlogPost', NamingConvention.SnakeCase); // → blog_posts
```

It throws a `TypeError` if the name is empty, missing or converts to an empty string, or if the convention isn't a `NamingConvention` value.

### Utility Functions

The case converters are also exported. They don't pluralize, and return an empty string for empty or missing input.

| Function       | Example                                          |
| -------------- | ------------------------------------------------ |
| `toCamelCase`  | `toCamelCase('user_profile')` → `'userProfile'`  |
| `toSnakeCase`  | `toSnakeCase('userProfile')` → `'user_profile'`  |
| `toKebabCase`  | `toKebabCase('userProfile')` → `'user-profile'`  |
| `toPascalCase` | `toPascalCase('user_profile')` → `'UserProfile'` |

## Advanced Usage

Most applications only need the global registration shown in [Quick Start](#quick-start). The examples below use the same imports.

### Registering on Connections

If you can't register the plugin globally, register it on each connection before defining its models:

```typescript
const options = { namingConvention: NamingConvention.SnakeCase };

const blogDB = mongoose.createConnection('mongodb://localhost:27017/blog');
const shopDB = mongoose.createConnection('mongodb://localhost:27017/shop');

blogDB.plugin(MongooseCollectionNamingPlugin, options);
shopDB.plugin(MongooseCollectionNamingPlugin, options);

const BlogPost = blogDB.model('BlogPost', blogPostSchema); // → blog_posts
const OrderItem = shopDB.model('OrderItem', orderItemSchema); // → order_items
```

This has some limits:

- **Same convention**: All connections of one instance that register the plugin must use the same convention.
- **Not combined with global registration**: On one instance, register the plugin globally or on its connections, not both.
- **Connections without the plugin**: Their models may also get the convention, because Mongoose shares the naming setting across the instance. For the same reason, an unknown convention can make them throw a `TypeError` too.
- **Shared schemas**: If a connection without the plugin uses a schema first, that schema may miss the convention on every connection. Pass `schema.clone()` to avoid this.

#### Connections created with `useDb()`

Mongoose doesn't copy plugins to the connections that `useDb()` returns. Either register the plugin globally, or register it on the original connection and on each `useDb()` connection. Otherwise, collection names can depend on which models are defined first.

```typescript
const options = { namingConvention: NamingConvention.KebabCase };

const mainDB = mongoose.createConnection('mongodb://localhost:27017/main');
const tenantDB = mainDB.useDb('tenant_a');

// Register on both before defining any models
mainDB.plugin(MongooseCollectionNamingPlugin, options);
tenantDB.plugin(MongooseCollectionNamingPlugin, options);

const BlogPost = tenantDB.model('BlogPost', blogPostSchema); // → blog-posts
```

Each `useDb()` call returns a new connection that needs the plugin. With `useCache: true`, Mongoose returns the same connection for the same database, so register the plugin on it only once.

### Separate Mongoose instances

To use the plugin on an instance other than the default, register it there and pass that instance as the `mongoose` option:

```typescript
const blog = new mongoose.Mongoose();

blog.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.KebabCase,
  mongoose: blog,
});

const BlogPost = blog.model('BlogPost', blogPostSchema); // → blog-posts
```

To register on a connection of a separate instance, pass the instance, not the connection:

```typescript
const shop = new mongoose.Mongoose();
const shopDB = shop.createConnection('mongodb://localhost:27017/shop');

shopDB.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.SnakeCase,
  mongoose: shop,
});

const OrderItem = shopDB.model('OrderItem', orderItemSchema); // → order_items
```

Keep these in mind:

- **One schema per instance**: Give each instance its own schema, or a `schema.clone()` made before the schema is first used. A schema already used on another instance may miss the convention.
- **Missing or misspelled option**: If you leave out `mongoose` or misspell it, the plugin changes the default instance instead, without an error. Adding the option later can change collection names on both instances.
- **Invalid value**: A value without a `pluralize` function, such as a connection or `null`, throws a `TypeError` when you define a model from an unused schema. Fix the option instead of catching the error: a retry with the same schema may silently use Mongoose's own name.

### Naming models without the plugin

The plugin changes a setting that all connections of a Mongoose instance share. A shared library that must not change the names of other models can use `toCollectionName` instead, and pass the result as the schema's `collection` option:

```typescript
import mongoose from 'mongoose';
import { NamingConvention, toCollectionName } from 'mongoose-collection-naming-plugin';

const libConnection = mongoose.createConnection('mongodb://localhost:27017/drivers');

const collection = toCollectionName('DriverProfile', NamingConvention.KebabCase);
const driverProfileSchema = new mongoose.Schema({ name: String }, { collection });

const DriverProfile = libConnection.model('DriverProfile', driverProfileSchema); // → driver-profiles
```

Keep these in mind:

- **Use the schema option, not the `model()` argument**: If you pass the name as the third argument of `connection.model()`, Mongoose ignores the schema's own `collection`. It also creates a new model when the name is already in use, instead of returning the existing one or throwing an `OverwriteModelError`.
- **One schema per model name**: Models with different names that use the same schema would share its collection.
- **Automatic naming**: If the library creates its own connections, it can register the plugin on a [separate Mongoose instance](#separate-mongoose-instances) instead. The global plugins and settings of the application don't apply there.

> **⚠️ Replacing the plugin with `toCollectionName`?** Models on other connections may have been using the convention too, and go back to Mongoose's own names. For example, `AuditEntry` changes from `audit-entries` to `auditentries`, which may be an empty collection. Before you upgrade, set `collection` on those schemas to keep their current names, or rename the collections in MongoDB.

## Troubleshooting

### A model doesn't get the expected name

The model was probably defined before the plugin was registered. With ES modules this is easy to miss, because imports run before the rest of the file. Register the plugin in its own file, and import that file first:

```typescript
// main.ts
import './register-plugin.js'; // calls mongoose.plugin(...)
import './models/blog-post.js'; // calls mongoose.model(...)
```

## Upgrading from 2.x

The plugin now throws a `TypeError` where 2.x silently chose a collection name.

**Unknown convention.** 2.x used `CamelCase` for a value that isn't a `NamingConvention`, such as `'kebab-case'` instead of `NamingConvention.KebabCase`. The model `BlogPost` was therefore stored in `blogPosts`.

- **To keep your current collections**, pass `NamingConvention.CamelCase` or remove the option.
- **To switch to another convention**, rename the collections in MongoDB first. With `NamingConvention.KebabCase`, `BlogPost` uses `blog-posts`, which may be an empty collection.

**Empty collection name.** 2.x gave a model an empty collection name if its own name converts to an empty string, such as a single non-breaking space. Rename the model or set `collection` on its schema.

Neither error affects models whose schema or `model()` call sets the collection name.

## Requirements

- Node.js >= 22.x (CI tests Node.js 22, 24, and 26)
- Mongoose >= 6.x (CI tests the latest Mongoose 6, 7, 8, and 9)

## Contributing

Contributions are welcome. For major changes, please open an issue first to discuss what you would like to change. For questions and bugs, use [GitHub issues](https://github.com/muhammedkamel/mongoose-collection-naming-plugin/issues).

<a href="https://github.com/muhammedkamel/mongoose-collection-naming-plugin/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=muhammedkamel/mongoose-collection-naming-plugin" alt="Contributors" />
</a>

## License

[MIT](LICENSE) © Mohamed Kamel

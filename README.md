<h1 align="center"> Mongoose Collection Naming Plugin </h1>
<p align="center">
  <b >
  A Mongoose plugin that enforces a standard naming convention for all MongoDB collections.
  </b>
</p>

<br>

![CI](https://github.com/muhammedkamel/mongoose-collection-naming-plugin/actions/workflows/ci.yml/badge.svg)
![release](https://github.com/muhammedkamel/mongoose-collection-naming-plugin/workflows/release/badge.svg)
[![npm version](https://badge.fury.io/js/mongoose-collection-naming-plugin.svg)](https://badge.fury.io/js/mongoose-collection-naming-plugin)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Description

A Mongoose plugin that automatically converts and standardizes MongoDB collection names according to your preferred naming convention. It handles pluralization and case conversion, ensuring consistent collection names across the models of a Mongoose instance.

**Features:**

- 🎯 Automatic collection name conversion to your chosen convention
- 📦 Built-in pluralization support
- 🔧 Four naming conventions supported: camelCase, snake_case, kebab-case, PascalCase
- 🌍 Global configuration for consistent naming across all models
- 📘 Full TypeScript support with type definitions
- ⚡ Zero configuration - works out of the box with sensible defaults
- 🔒 Simple and predictable - one convention per Mongoose instance, shared by its connections
- 🔄 Dual module support - works with both CommonJS and ES modules

## Installation

### npm

```sh
npm install mongoose-collection-naming-plugin
```

### yarn

```sh
yarn add mongoose-collection-naming-plugin
```

### pnpm

```sh
pnpm add mongoose-collection-naming-plugin
```

## Quick Start

> **💡 Tip**: Register this plugin globally at application startup, before defining any models.

### TypeScript

```typescript
import mongoose from 'mongoose';
import { MongooseCollectionNamingPlugin, NamingConvention } from 'mongoose-collection-naming-plugin';

// Step 1: Apply plugin globally at startup (uses camelCase by default)
mongoose.plugin(MongooseCollectionNamingPlugin);

// Step 2: Create your models as usual
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
});

const User = mongoose.model('User', userSchema);
// Collection name will be: "users" (camelCase by default)
```

### JavaScript

```javascript
const mongoose = require('mongoose');
const { MongooseCollectionNamingPlugin, NamingConvention } = require('mongoose-collection-naming-plugin');

// Step 1: Apply plugin globally with custom convention
mongoose.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.SnakeCase,
});

// Step 2: Create your models as usual
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
});

const User = mongoose.model('User', userSchema);
// Collection name will be: "users" (snake_case)
```

## Naming Conventions

The plugin supports four naming conventions:

### 1. CamelCase (Default)

```typescript
mongoose.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.CamelCase,
});
```

**Examples:**

- `User` → `users`
- `BlogPost` → `blogPosts`
- `UserProfile` → `userProfiles`
- `product_category` → `productCategories`

### 2. SnakeCase

```typescript
mongoose.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.SnakeCase,
});
```

**Examples:**

- `User` → `users`
- `BlogPost` → `blog_posts`
- `UserProfile` → `user_profiles`
- `productCategory` → `product_categories`
- `API-Key` → `a_p_i_keys`

### 3. KebabCase

```typescript
mongoose.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.KebabCase,
});
```

**Examples:**

- `User` → `users`
- `BlogPost` → `blog-posts`
- `UserProfile` → `user-profiles`
- `productCategory` → `product-categories`

### 4. PascalCase

```typescript
mongoose.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.PascalCase,
});
```

**Examples:**

- `User` → `Users`
- `blogPost` → `BlogPosts`
- `user_profile` → `UserProfiles`
- `product-category` → `ProductCategories`

## Usage

> **⚠️ Important**: Registering this plugin **globally** at application startup is recommended. You can also [register it on connections](#registering-on-connections), within limits. Do not register it per-schema.

### Correct Usage (Global Plugin)

Apply the plugin globally to affect the models of a Mongoose instance, here the default one:

```typescript
import mongoose from 'mongoose';
import { MongooseCollectionNamingPlugin, NamingConvention } from 'mongoose-collection-naming-plugin';

// Configure once at application startup - BEFORE defining any models
mongoose.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.SnakeCase,
});

// All models will now automatically use snake_case
const User = mongoose.model('User', userSchema); // → users
const BlogPost = mongoose.model('BlogPost', blogSchema); // → blog_posts
const Comment = mongoose.model('Comment', commentSchema); // → comments
```

### ❌ Incorrect Usage

**Do NOT apply the plugin per-schema:**

```typescript
// ❌ WRONG - Don't do this!
userSchema.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.CamelCase,
});

productSchema.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.SnakeCase,
});

// This will cause issues - the last applied convention affects every model defined after it
```

## API Reference

### `MongooseCollectionNamingPlugin`

The main plugin function.

**Type Signature:**

```typescript
function MongooseCollectionNamingPlugin(
  schema: mongoose.Schema,
  options?: {
    namingConvention?: NamingConvention;
    mongoose?: Pick<mongoose.Mongoose, 'pluralize'> | undefined;
  },
): void;
```

**Parameters:**

- `schema` (mongoose.Schema) - The Mongoose schema to apply the plugin to
- `options` (Object, optional) - Configuration options
  - `namingConvention` (NamingConvention, optional) - The naming convention to use. Defaults to `NamingConvention.CamelCase`
  - `mongoose` (`Pick<mongoose.Mongoose, 'pluralize'>`, optional) - The Mongoose instance the convention applies to. Defaults to the default instance. Pass the instance the plugin is registered on; this is required for [any other instance](#separate-mongoose-instances)

### `NamingConvention` Enum

Available naming conventions:

```typescript
enum NamingConvention {
  CamelCase = 'CamelCase', // userProfiles
  SnakeCase = 'SnakeCase', // user_profiles
  KebabCase = 'KebabCase', // user-profiles
  PascalCase = 'PascalCase', // UserProfiles
}
```

### Utility Functions

The plugin also exports utility functions for case conversion that you can use independently:

#### `toCamelCase(input?: string): string`

Converts a string to camelCase format.

```typescript
import { toCamelCase } from 'mongoose-collection-naming-plugin';

toCamelCase('user_profile');      // returns 'userProfile'
toCamelCase('blog-post');         // returns 'blogPost'
toCamelCase('ProductCategory');   // returns 'productCategory'
```

#### `toSnakeCase(input?: string): string`

Converts a string to snake_case format.

```typescript
import { toSnakeCase } from 'mongoose-collection-naming-plugin';

toSnakeCase('userProfile');       // returns 'user_profile'
toSnakeCase('blog-post');         // returns 'blog_post'
toSnakeCase('ProductCategory');   // returns 'product_category'
```

#### `toKebabCase(input?: string): string`

Converts a string to kebab-case format.

```typescript
import { toKebabCase } from 'mongoose-collection-naming-plugin';

toKebabCase('userProfile');       // returns 'user-profile'
toKebabCase('product_category');  // returns 'product-category'
toKebabCase('BlogPost');          // returns 'blog-post'
```

#### `toPascalCase(input?: string): string`

Converts a string to PascalCase format.

```typescript
import { toPascalCase } from 'mongoose-collection-naming-plugin';

toPascalCase('user_profile');     // returns 'UserProfile'
toPascalCase('blog-post');        // returns 'BlogPost'
toPascalCase('productCategory');  // returns 'ProductCategory'
```

## Advanced Examples

### Mixed Input Formats

The plugin handles various input formats correctly:

```typescript
mongoose.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.SnakeCase,
});

// All of these convert correctly to snake_case:
mongoose.model('UserProfile', schema); // → user_profiles
mongoose.model('user-profile', schema); // → user_profiles
mongoose.model('user_profile', schema); // → user_profiles
mongoose.model('userProfile', schema); // → user_profiles
```

### With Mongoose Connection

```typescript
import mongoose from 'mongoose';
import { MongooseCollectionNamingPlugin, NamingConvention } from 'mongoose-collection-naming-plugin';

async function connectDB() {
  // Apply plugin before connecting
  mongoose.plugin(MongooseCollectionNamingPlugin, {
    namingConvention: NamingConvention.SnakeCase,
  });

  await mongoose.connect('mongodb://localhost:27017/myapp');

  console.log('Connected to MongoDB with snake_case collections');
}
```

### Registering on Connections

If you can't register the plugin globally, register it on each connection before defining its models:

```typescript
import mongoose from 'mongoose';
import { MongooseCollectionNamingPlugin, NamingConvention } from 'mongoose-collection-naming-plugin';

const options = { namingConvention: NamingConvention.SnakeCase };

const blogDB = mongoose.createConnection('mongodb://localhost:27017/blog');
const shopDB = mongoose.createConnection('mongodb://localhost:27017/shop');

// Connections of one instance must use the same convention
blogDB.plugin(MongooseCollectionNamingPlugin, options);
shopDB.plugin(MongooseCollectionNamingPlugin, options);

const BlogPost = blogDB.model('BlogPost', blogPostSchema); // → blog_posts
const OrderItem = shopDB.model('OrderItem', orderItemSchema); // → order_items
```

This is supported within these limits:

- **One convention per instance**: The connections of one Mongoose instance share one convention, so those that register the plugin must use the same one.
- **Not combined with global registration**: On one instance, register the plugin globally or on its connections, not both.
- **Connections without the plugin**: The naming setting is shared by the whole Mongoose instance, so models defined on connections that don't register the plugin may also use the convention.
- **Schemas already used without the plugin**: A schema already used on a connection without the plugin may miss the convention. Pass `schema.clone()` to avoid this.
- **Separate instances**: On a connection of a separate instance, pass that instance as the `mongoose` option. See [Separate Mongoose instances](#separate-mongoose-instances).

#### Connections created with `useDb()`

Mongoose doesn't copy a connection's plugins to the connections that `useDb()` returns. If only the original connection registers the plugin, the collection names on both can depend on which models are defined first.

Either [register the plugin globally](#correct-usage-global-plugin), or register it on the original connection and on each `useDb()` connection:

```typescript
import mongoose from 'mongoose';
import { MongooseCollectionNamingPlugin, NamingConvention } from 'mongoose-collection-naming-plugin';

const options = { namingConvention: NamingConvention.KebabCase };

const mainDB = mongoose.createConnection('mongodb://localhost:27017/main');
const tenantDB = mainDB.useDb('tenant_a');

// Register on both before defining any models
mainDB.plugin(MongooseCollectionNamingPlugin, options);
tenantDB.plugin(MongooseCollectionNamingPlugin, options);

const BlogPost = tenantDB.model('BlogPost', blogPostSchema); // → blog-posts
```

The limits above apply here too. Also keep these in mind:

- **Shared schemas**: Register the plugin on each connection before defining its models. If a connection without the plugin uses a shared schema first, that schema may miss the convention on every connection.
- **Repeated calls**: Each `useDb()` call returns a new connection that needs the plugin. With `useCache: true`, Mongoose returns the same connection for the same database, so register the plugin on it only once.

> **⚠️ Warning**: In an existing application, this can change collection names, for example from `blogposts` to `blog-posts`. The plugin doesn't rename collections or move data, so check your existing collections first.

### Separate Mongoose instances

The plugin changes the default Mongoose instance unless you pass another one as the `mongoose` option. The option is required for any instance other than the default, and must be the instance you register the plugin on:

```typescript
import mongoose from 'mongoose';
import { MongooseCollectionNamingPlugin, NamingConvention } from 'mongoose-collection-naming-plugin';

const blog = new mongoose.Mongoose();

blog.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.KebabCase,
  mongoose: blog,
});

const BlogPost = blog.model('BlogPost', blogPostSchema); // → blog-posts
```

To register on a connection of a separate instance, pass the instance that owns the connection, not the connection itself:

```typescript
import mongoose from 'mongoose';
import { MongooseCollectionNamingPlugin, NamingConvention } from 'mongoose-collection-naming-plugin';

const shop = new mongoose.Mongoose();
const shopDB = shop.createConnection('mongodb://localhost:27017/shop');

shopDB.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.SnakeCase,
  mongoose: shop,
});

const OrderItem = shopDB.model('OrderItem', orderItemSchema); // → order_items
```

Keep these in mind:

- **One schema per instance**: Each instance needs its own schema, or a clone (`schema.clone()`) made before the schema is first used. A schema already used on another instance may miss the convention.
- **Invalid values**: A `mongoose` value without a `pluralize` function, such as a connection or `null`, throws a `TypeError` when a model is defined from a schema that has not been used yet. Fix the option rather than catching the error: when the plugin is registered on an instance, defining the model again from the same schema does not throw, and the model gets Mongoose's own collection name.

> **⚠️ Warning**: A misspelled option name, such as `mongose`, is not detected and changes the default instance instead.

Use one convention per database. If several instances or connections use the same database, give them the same convention. The plugin does not check this.

For each database that needs a different convention, use a separate instance.

### Real-World Application Structure

```typescript
// src/config/database.ts
import mongoose from 'mongoose';
import { MongooseCollectionNamingPlugin, NamingConvention } from 'mongoose-collection-naming-plugin';

export function setupDatabase() {
  // Configure naming convention for all models
  mongoose.plugin(MongooseCollectionNamingPlugin, {
    namingConvention: NamingConvention.SnakeCase,
  });

  // Other global plugins...
}

// src/models/User.ts
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  createdAt: { type: Date, default: Date.now },
});

export const User = mongoose.model('User', userSchema);
// Collection: "users"

// src/models/BlogPost.ts
import mongoose from 'mongoose';

const blogPostSchema = new mongoose.Schema({
  title: String,
  content: String,
  authorId: mongoose.Schema.Types.ObjectId,
});

export const BlogPost = mongoose.model('BlogPost', blogPostSchema);
// Collection: "blog_posts"
```

## Important Notes

### ⚠️ Global Behavior

**Global registration is recommended.** [Registering on connections](#registering-on-connections) is supported within limits.

1. **Register at Startup**: Register the plugin globally at application startup, before defining any models:

   ```typescript
   // ✅ CORRECT - Register globally at startup
   import mongoose from 'mongoose';
   import { MongooseCollectionNamingPlugin, NamingConvention } from 'mongoose-collection-naming-plugin';

   mongoose.plugin(MongooseCollectionNamingPlugin, {
     namingConvention: NamingConvention.SnakeCase,
   });

   // Then define all your models - they automatically use snake_case
   ```

2. **Single Convention Per Instance**: Each Mongoose instance uses one naming convention, shared by its connections. Mixed conventions on one instance are not supported:

   ```typescript
   // ❌ WRONG - Don't apply multiple times with different conventions!
   mongoose.plugin(MongooseCollectionNamingPlugin, {
     namingConvention: NamingConvention.CamelCase,
   });

   // Later in your code...
   mongoose.plugin(MongooseCollectionNamingPlugin, {
     namingConvention: NamingConvention.SnakeCase, // This overwrites the first one!
   });
   // Models defined from now on with new schemas use snake_case, but earlier models keep their camelCase names
   ```

3. **Per-Schema Usage Not Supported**: Do not apply this plugin to individual schemas, as it changes the configuration of the selected Mongoose instance. Register it globally or on connections instead.

### 📚 Pluralization

The plugin uses the [pluralize](https://www.npmjs.com/package/pluralize) library for automatic pluralization:

- `User` → `users`
- `Person` → `people` (irregular plural)
- `Mouse` → `mice` (irregular plural)
- `Category` → `categories`

### 🎯 Explicit Collection Names

If you explicitly set a collection name in your schema, this plugin will **not** override it:

```typescript
const userSchema = new mongoose.Schema(
  {
    name: String,
  },
  {
    collection: 'my_custom_users', // This will NOT be changed by the plugin
  },
);
```

## 🔄 Migration Guide

If you're adding this plugin to an existing application:

### Step 1: Apply the Plugin

```typescript
mongoose.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.SnakeCase,
});
```

### Step 2: Rename Existing Collections

```typescript
// Example migration script
async function migrateCollections() {
  const db = mongoose.connection.db;

  await db.collection('users').rename('users'); // Already correct
  await db.collection('blogposts').rename('blog_posts');
  await db.collection('userprofiles').rename('user_profiles');

  console.log('Collections renamed successfully');
}
```

### Upgrading: adding the `mongoose` option to a separate instance

This applies if your application already registers the plugin on a separate Mongoose instance without the `mongoose` option. In that setup the convention goes to the default instance, so adding the option changes collection names on **both** instances. For the model `BlogPost` with kebab-case:

| Models on             | Without the option | With the option                                         |
| --------------------- | ------------------ | ------------------------------------------------------- |
| The separate instance | `blogposts`        | `blog-posts`                                            |
| The default instance  | `blog-posts`       | `blogposts`, unless the plugin is also registered there |

Your application then reads and writes different collections, which may be empty. Before adding the option, either rename your MongoDB collections (a manual step that affects data), or keep the current names by setting `collection` on the affected schemas of both instances:

```typescript
import mongoose from 'mongoose';
import { MongooseCollectionNamingPlugin, NamingConvention } from 'mongoose-collection-naming-plugin';

const blog = new mongoose.Mongoose();

blog.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.KebabCase,
  mongoose: blog,
});

// Separate instance: keep the name it had without the option
const separateSchema = new mongoose.Schema({ title: String }, { collection: 'blogposts' });
const BlogPost = blog.model('BlogPost', separateSchema); // → blogposts

// Default instance: keep the name it had without the option
const defaultSchema = new mongoose.Schema({ title: String }, { collection: 'blog-posts' });
const DefaultBlogPost = mongoose.model('BlogPost', defaultSchema); // → blog-posts
```

To keep the convention for the other models of the default instance, also register the plugin there:

```typescript
mongoose.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.KebabCase,
});
```

Without the option, the default instance changes only after a model has been defined on the separate instance. Default instance models defined before that have Mongoose's own names, so check the names in your database. Registering the plugin on the default instance changes those names too, so set `collection` on those schemas to keep them.

## 🔧 Troubleshooting

### Collections not being renamed

**Problem**: Models are still using old collection names.

**Solution**: Ensure the plugin is applied **before** calling `mongoose.model()`:

```typescript
// ✅ Correct order
mongoose.plugin(MongooseCollectionNamingPlugin);
const User = mongoose.model('User', userSchema);

// ❌ Wrong order
const User = mongoose.model('User', userSchema);
mongoose.plugin(MongooseCollectionNamingPlugin); // Too late!
```

### Mixed naming conventions not working

**Problem**: Trying to use different conventions for different models doesn't work.

**Solution**: This is by design. The plugin supports a single naming convention per Mongoose instance, shared by its connections, whether you register it globally (recommended) or on connections. Choose one convention and register it at startup:

```typescript
// ✅ Correct - one convention for the instance
mongoose.plugin(MongooseCollectionNamingPlugin, {
  namingConvention: NamingConvention.SnakeCase,
});
```

If another database needs a different convention, use a [separate Mongoose instance](#separate-mongoose-instances). For individual models that need different naming, set the collection name explicitly:

```typescript
// For models that need different naming
const specialSchema = new mongoose.Schema(
  { name: String },
  { collection: 'SpecialCollectionName' }, // Explicit override
);
```

## 📋 Requirements

- Node.js >= 22.x (CI tests Node.js 22, 24, and 26)
- Mongoose >= 6.x (CI tests the latest Mongoose 6, 7, 8, and 9)

## 🔄 Module System Support

This package supports both CommonJS and ES modules out of the box:

### ES Modules (ESM)

```typescript
import mongoose from 'mongoose';
import { MongooseCollectionNamingPlugin, NamingConvention } from 'mongoose-collection-naming-plugin';
```

### CommonJS (CJS)

```javascript
const mongoose = require('mongoose');
const { MongooseCollectionNamingPlugin, NamingConvention } = require('mongoose-collection-naming-plugin');
```

The package automatically provides the correct module format based on your project configuration.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request. For major changes, please open an issue first to discuss what you would like to change.

This project exists thanks to all the people who contribute:

<a href="https://github.com/muhammedkamel/mongoose-collection-naming-plugin/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=muhammedkamel/mongoose-collection-naming-plugin" alt="Contributors" />
</a>

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 💬 Support

If you have any questions or issues, please open an issue on [GitHub](https://github.com/muhammedkamel/mongoose-collection-naming-plugin/issues).

---

<p align="center">Made with ❤️ by Mohamed Kamel</p>

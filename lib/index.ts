import mongoose from 'mongoose';
import pluralize from 'pluralize';
import {
  toCamelCase,
  toKebabCase,
  toPascalCase,
  toSnakeCase,
} from './string.util';
export * from './string.util';

/**
 * Supported naming conventions for MongoDB collection names.
 *
 * @enum {string}
 */
export enum NamingConvention {
  /** camelCase format: userProfiles, blogPosts */
  CamelCase = 'CamelCase',
  /** snake_case format: user_profiles, blog_posts */
  SnakeCase = 'SnakeCase',
  /** kebab-case format: user-profiles, blog-posts */
  KebabCase = 'KebabCase',
  /** PascalCase format: UserProfiles, BlogPosts */
  PascalCase = 'PascalCase',
}

type CaseConverter = (input: string) => string;

/**
 * Returns the appropriate case converter function based on the naming convention.
 *
 * @param namingConvention - The desired naming convention. Defaults to CamelCase if not provided.
 * @returns A function that converts strings to the specified case format.
 * @internal
 */
function getCaseConverter(namingConvention?: NamingConvention): CaseConverter {
  switch (namingConvention) {
    case NamingConvention.SnakeCase:
      return toSnakeCase;

    case NamingConvention.KebabCase:
      return toKebabCase;

    case NamingConvention.PascalCase:
      return toPascalCase;

    case NamingConvention.CamelCase:

    // fall through
    default:
      return toCamelCase;
  }
}

/**
 * Tells whether a convention can be used: a {@link NamingConvention} value, or `undefined`
 * for the default.
 *
 * @param namingConvention - The value to check. JavaScript callers can pass anything, and
 *                           Mongoose does not type plugin options.
 * @returns `true` if the convention can be used.
 * @internal
 */
function isSupportedConvention(namingConvention: unknown): boolean {
  return (
    namingConvention === undefined ||
    Object.values<unknown>(NamingConvention).includes(namingConvention)
  );
}

/**
 * Creates a collection name converter function that pluralizes and converts names
 * according to the specified naming convention.
 *
 * @param options - Configuration options for the converter.
 * @param options.namingConvention - The naming convention to apply. Defaults to CamelCase.
 * @returns A function that takes a model name and returns the converted collection name.
 * @internal
 */
function convertCollectionName(options?: {
  namingConvention?: NamingConvention | undefined;
}): (collectionName: string) => string {
  return (collectionName: string): string => {
    const pluralizedCollectionName = pluralize(collectionName);

    return getCaseConverter(options?.namingConvention)(
      pluralizedCollectionName,
    );
  };
}

/**
 * Creates the naming function that the plugin sets on a Mongoose instance.
 *
 * It checks its input on every call. Mongoose does not run a global plugin again for a
 * schema after an error, so an error thrown by the plugin itself could be skipped.
 *
 * @param options - The options of the plugin.
 * @param options.namingConvention - The naming convention to apply. Defaults to CamelCase.
 * @returns A function that takes a model name and returns its collection name.
 * @internal
 */
function createPluginNaming(options?: {
  namingConvention?: NamingConvention | undefined;
}): (modelName: string) => string {
  const convert = convertCollectionName(options);

  return (modelName: string): string => {
    if (!isSupportedConvention(options?.namingConvention)) {
      throw new TypeError(
        'MongooseCollectionNamingPlugin: the `namingConvention` option must be a NamingConvention value. Earlier versions used CamelCase instead: pass NamingConvention.CamelCase to keep those collection names.',
      );
    }

    const collectionName = convert(modelName);

    if (collectionName === '') {
      throw new TypeError(
        'MongooseCollectionNamingPlugin: the model name must convert to a non-empty collection name. Rename the model or set `collection` on its schema.',
      );
    }

    return collectionName;
  };
}

/**
 * Returns the collection name for a model name, without registering the plugin.
 *
 * Use it to name single models, for example in a shared library that must not change the
 * names of other models. It has no side effects. To name every model of an application,
 * use {@link MongooseCollectionNamingPlugin} instead.
 *
 * @param name - The model name. It must be a non-empty string.
 * @param namingConvention - The naming convention to use. Defaults to CamelCase.
 * @returns The pluralized name in the chosen convention.
 * @throws TypeError if `name` is empty, missing, not a string, or converts to an empty
 *         string, or if `namingConvention` is neither `undefined` nor a
 *         {@link NamingConvention} value.
 *
 * @example
 * ```typescript
 * toCollectionName('BlogPost')                             // returns 'blogPosts'
 * toCollectionName('BlogPost', NamingConvention.SnakeCase) // returns 'blog_posts'
 * ```
 *
 * @example
 * ```typescript
 * // Pass the result as the `collection` option of the schema
 * const driverProfileSchema = new mongoose.Schema(
 *   { name: String },
 *   {
 *     collection: toCollectionName('DriverProfile', NamingConvention.KebabCase),
 *   },
 * );
 *
 * const DriverProfile = connection.model('DriverProfile', driverProfileSchema);
 * // Collection name will be: "driver-profiles"
 * ```
 *
 * @remarks
 * - Passing the result as the collection argument of `connection.model()` is not
 *   recommended. Mongoose then skips its check for an existing model and ignores the
 *   `collection` option of the schema.
 * - Do not use a schema with a computed `collection` for models with different names. They
 *   would share a collection.
 * - Discriminators use the collection of their base schema, so set the option there.
 * - With the plugin, Mongoose keeps the model names `system.profile` and `system.indexes`
 *   unchanged. This function converts them like any other name.
 */
export function toCollectionName(
  name: string,
  namingConvention?: NamingConvention,
): string {
  if (typeof name !== 'string' || name === '') {
    throw new TypeError('toCollectionName: `name` must be a non-empty string.');
  }

  if (!isSupportedConvention(namingConvention)) {
    throw new TypeError(
      'toCollectionName: `namingConvention` must be a NamingConvention value.',
    );
  }

  const collectionName = convertCollectionName({ namingConvention })(name);

  // Mongoose ignores an empty `collection` and uses its own name instead.
  if (collectionName === '') {
    throw new TypeError(
      'toCollectionName: `name` must convert to a non-empty collection name.',
    );
  }

  return collectionName;
}

/**
 * A Mongoose plugin that automatically converts and standardizes MongoDB collection names
 * according to your preferred naming convention.
 *
 * Register this plugin at application startup, before defining any models. Global
 * registration, on a Mongoose instance, is recommended.
 * It handles pluralization and case conversion, ensuring consistent collection names
 * across the models of a Mongoose instance.
 *
 * @param schema - The Mongoose schema instance. This parameter is required by Mongoose's
 *                 plugin signature but is not directly used by this plugin, which changes
 *                 the naming setting of a Mongoose instance.
 * @param options - Configuration options for the plugin.
 * @param options.namingConvention - The naming convention to use for all collection names.
 *                                    Defaults to CamelCase if not specified.
 * @param options.mongoose - The Mongoose instance the convention applies to. Defaults to
 *                            the default instance. It must be the instance the plugin is
 *                            registered on (or the instance of that connection), and is
 *                            required for any instance other than the default.
 * @throws TypeError if `options.mongoose` has no `pluralize` function. The naming function
 *         that the plugin sets also throws a TypeError, as described in the remarks.
 *
 * @example
 * ```typescript
 * // Apply globally with default camelCase convention
 * mongoose.plugin(MongooseCollectionNamingPlugin);
 *
 * const User = mongoose.model('User', userSchema);
 * // Collection name will be: "users"
 * ```
 *
 * @example
 * ```typescript
 * // Apply globally with snake_case convention
 * mongoose.plugin(MongooseCollectionNamingPlugin, {
 *   namingConvention: NamingConvention.SnakeCase,
 * });
 *
 * const BlogPost = mongoose.model('BlogPost', blogPostSchema);
 * // Collection name will be: "blog_posts"
 * ```
 *
 * @example
 * ```typescript
 * // Apply to a separate Mongoose instance
 * const instance = new mongoose.Mongoose();
 *
 * instance.plugin(MongooseCollectionNamingPlugin, {
 *   namingConvention: NamingConvention.KebabCase,
 *   mongoose: instance,
 * });
 *
 * const BlogPost = instance.model('BlogPost', blogPostSchema);
 * // Collection name will be: "blog-posts"
 * ```
 *
 * @remarks
 * - Global registration is recommended. Registering on connections is supported when the
 *   connections of one instance all use the same convention. Do not combine global and
 *   connection registration on one instance.
 * - Each Mongoose instance uses one naming convention, shared by its connections. Models on
 *   connections of that instance that do not register the plugin may also use it.
 * - Use one convention per database. If several instances or connections use the same
 *   database, give them the same convention. The plugin does not check this.
 * - For each database that needs a different convention, use a separate instance.
 * - A `mongoose` value without a `pluralize` function, such as a connection or `null`,
 *   throws a `TypeError` when a model is defined from a schema that has not been used yet.
 * - A `namingConvention` that is neither `undefined` nor a {@link NamingConvention} value
 *   throws a `TypeError` each time a model without an explicit `collection` is defined. Once
 *   the plugin has run, this also affects connections of the instance that do not register it.
 * - A model name that converts to an empty string, such as a single non-breaking space, also
 *   throws a `TypeError`. Rename the model or set `collection` on its schema.
 * - A misspelled option name (such as `mongose`) is not detected, and the default instance
 *   changes instead.
 * - A schema already used on a connection without the plugin may miss the convention. Pass
 *   `schema.clone()` to avoid this.
 * - Connections created with `useDb()` do not inherit the plugin. Register it globally, or on
 *   the original connection and each `useDb()` connection before defining any models.
 * - Each instance needs its own schema, or a clone made before the schema is first used.
 * - Registering on individual schemas is not supported.
 * - If you explicitly set a collection name in your schema options, this plugin will not override it.
 * - To name models without changing a Mongoose instance, use {@link toCollectionName}.
 * - The plugin uses the `pluralize` library for automatic pluralization of collection names.
 *
 * @see {@link NamingConvention} for available naming conventions
 */
export function MongooseCollectionNamingPlugin(
  schema: mongoose.Schema,
  options?: {
    namingConvention?: NamingConvention;
    mongoose?: Pick<mongoose.Mongoose, 'pluralize'> | undefined;
  },
): void {
  // Not `??`: `null` is an invalid value, not an omitted one.
  const { mongoose: target = mongoose } = options ?? {};

  if (typeof target?.pluralize !== 'function') {
    throw new TypeError(
      'MongooseCollectionNamingPlugin: the `mongoose` option must be a Mongoose instance with a `pluralize` function.',
    );
  }

  target.pluralize(createPluginNaming(options));
}

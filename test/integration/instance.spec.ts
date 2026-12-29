import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import {
  MongooseCollectionNamingPlugin,
  NamingConvention,
} from '../../lib/index';

// Never register the plugin on the default instance in this file: Mongoose has
// no public way to remove a global plugin. Selecting no instance still changes
// the default setting, so it is saved and restored.
describe('MongooseCollectionNamingPlugin on a selected instance', () => {
  let defaultSetting: ReturnType<typeof mongoose.pluralize>;
  const connections: mongoose.Connection[] = [];

  // Collection names are set when a model is defined, so no server is needed.
  function createConnection(instance: mongoose.Mongoose): mongoose.Connection {
    const connection = instance.createConnection();

    connections.push(connection);

    return connection;
  }

  function createSchema(options: { collection?: string } = {}) {
    return new mongoose.Schema(
      { title: String },
      { autoCreate: false, autoIndex: false, ...options },
    );
  }

  beforeAll(() => {
    defaultSetting = mongoose.pluralize();
  });

  afterEach(async () => {
    mongoose.pluralize(defaultSetting);
    mongoose.deleteModel(/.+/);

    await Promise.all(
      connections.splice(0).map((connection) => connection.close()),
    );
  });

  describe('Registration on a selected instance', () => {
    it('should use camelCase by default', () => {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, { mongoose: instance });

      const BlogPost = instance.model('BlogPost', createSchema());

      expect(BlogPost.collection.name).toBe('blogPosts');
    });

    it('should use the selected convention', () => {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, {
        namingConvention: NamingConvention.KebabCase,
        mongoose: instance,
      });

      const BlogPost = instance.model('BlogPost', createSchema());

      expect(BlogPost.collection.name).toBe('blog-posts');
    });

    it('should support registration on a connection of the instance', () => {
      const instance = new mongoose.Mongoose();
      const connection = createConnection(instance);

      connection.plugin(MongooseCollectionNamingPlugin, {
        namingConvention: NamingConvention.KebabCase,
        mongoose: instance,
      });

      const BlogPost = connection.model('BlogPost', createSchema());

      expect(BlogPost.collection.name).toBe('blog-posts');
    });

    it('should apply to a model on a connection of the registering instance', () => {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, {
        namingConvention: NamingConvention.KebabCase,
        mongoose: instance,
      });

      const BlogPost = createConnection(instance).model(
        'BlogPost',
        createSchema(),
      );

      expect(BlogPost.collection.name).toBe('blog-posts');
    });

    it('should apply to a model on a useDb() connection of the registering instance', () => {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, {
        namingConvention: NamingConvention.KebabCase,
        mongoose: instance,
      });

      const BlogPost = createConnection(instance)
        .useDb('tenant_a')
        .model('BlogPost', createSchema());

      expect(BlogPost.collection.name).toBe('blog-posts');
    });

    it('should support a schema shared by connections of the instance', () => {
      const instance = new mongoose.Mongoose();
      const first = createConnection(instance);
      const second = createConnection(instance);
      const options = {
        namingConvention: NamingConvention.KebabCase,
        mongoose: instance,
      };

      first.plugin(MongooseCollectionNamingPlugin, options);
      second.plugin(MongooseCollectionNamingPlugin, options);

      const schema = createSchema();

      expect(first.model('BlogPost', schema).collection.name).toBe(
        'blog-posts',
      );
      expect(second.model('BlogPost', schema).collection.name).toBe(
        'blog-posts',
      );
    });

    it('should not override explicit collection names', () => {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, { mongoose: instance });

      const Item = instance.model(
        'Item',
        new mongoose.Schema(
          { name: String },
          { collection: 'My_Items', autoCreate: false, autoIndex: false },
        ),
      );

      expect(Item.collection.name).toBe('My_Items');
    });

    it('should convert model names that contain separators', () => {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, { mongoose: instance });

      const UserProfile = instance.model('user_profile', createSchema());

      expect(UserProfile.collection.name).toBe('userProfiles');
    });
  });

  describe('Unknown convention', () => {
    const conventionError = new TypeError(
      'MongooseCollectionNamingPlugin: the `namingConvention` option must be a NamingConvention value. Earlier versions used CamelCase instead: pass NamingConvention.CamelCase to keep those collection names.',
    );

    function createInstance(namingConvention: unknown): mongoose.Mongoose {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, {
        namingConvention,
        mongoose: instance,
      });

      return instance;
    }

    it('should throw for a misspelled convention', () => {
      const instance = createInstance('kebab-case');

      expect(() => instance.model('BlogPost', createSchema())).toThrow(
        conventionError,
      );
    });

    it('should throw when null is given as the convention', () => {
      const instance = createInstance(null);

      expect(() => instance.model('BlogPost', createSchema())).toThrow(
        conventionError,
      );
    });

    it('should use camelCase when the convention is undefined', () => {
      const BlogPost = createInstance(undefined).model(
        'BlogPost',
        createSchema(),
      );

      expect(BlogPost.collection.name).toBe('blogPosts');
    });

    // Mongoose does not run the plugin again for a schema after an error.
    it('should throw again when the model is defined again from the same schema', () => {
      const instance = createInstance('kebab-case');
      const schema = createSchema();
      const define = () => instance.model('BlogPost', schema);

      expect(define).toThrow(conventionError);
      expect(define).toThrow(conventionError);
    });

    it('should also throw on a connection without the plugin once the plugin has run', () => {
      const instance = new mongoose.Mongoose();
      const withPlugin = createConnection(instance);
      const withoutPlugin = createConnection(instance);

      withPlugin.plugin(MongooseCollectionNamingPlugin, {
        namingConvention: 'kebab-case',
        mongoose: instance,
      });

      const EarlyEntry = withoutPlugin.model('EarlyEntry', createSchema());

      expect(EarlyEntry.collection.name).toBe('earlyentries');
      expect(() => withPlugin.model('BlogPost', createSchema())).toThrow(
        conventionError,
      );
      expect(() => withoutPlugin.model('AuditEntry', createSchema())).toThrow(
        conventionError,
      );
    });

    it('should keep an explicit collection name', () => {
      const Item = createInstance('kebab-case').model(
        'Item',
        createSchema({ collection: 'My_Items' }),
      );

      expect(Item.collection.name).toBe('My_Items');
    });
  });

  describe('Name that converts to an empty string', () => {
    const nameError = new TypeError(
      'MongooseCollectionNamingPlugin: the model name must convert to a non-empty collection name. Rename the model or set `collection` on its schema.',
    );

    // On an open connection, Mongoose 6 and 7 throw for an empty collection name
    // without the plugin's check, so the connections stay unopened.
    function createPluginConnection(
      namingConvention?: NamingConvention,
    ): mongoose.Connection {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, {
        namingConvention,
        mongoose: instance,
      });

      return createConnection(instance);
    }

    it.each(Object.values(NamingConvention))(
      'should throw for a model name that %s converts to an empty string',
      (namingConvention) => {
        const connection = createPluginConnection(namingConvention);

        expect(() => connection.model('\u00a0', createSchema())).toThrow(
          nameError,
        );
      },
    );

    // Mongoose 8 and 9 throw their own error before they ask the plugin.
    it('should throw for an empty model name', () => {
      const connection = createPluginConnection();

      expect(() => connection.model('', createSchema())).toThrow(TypeError);
    });

    it('should keep an explicit collection name', () => {
      const Item = createPluginConnection().model(
        '\u00a0',
        createSchema({ collection: 'My_Items' }),
      );

      expect(Item.collection.name).toBe('My_Items');
    });
  });

  describe('Separate conventions', () => {
    it('should keep a different convention on each instance', () => {
      const kebab = new mongoose.Mongoose();
      const snake = new mongoose.Mongoose();

      kebab.plugin(MongooseCollectionNamingPlugin, {
        namingConvention: NamingConvention.KebabCase,
        mongoose: kebab,
      });
      snake.plugin(MongooseCollectionNamingPlugin, {
        namingConvention: NamingConvention.SnakeCase,
        mongoose: snake,
      });

      const KebabPost = kebab.model('BlogPost', createSchema());
      const SnakePost = snake.model('BlogPost', createSchema());

      expect(KebabPost.collection.name).toBe('blog-posts');
      expect(SnakePost.collection.name).toBe('blog_posts');
    });

    it('should not change the default instance', () => {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, {
        namingConvention: NamingConvention.KebabCase,
        mongoose: instance,
      });

      // The plugin only runs when a model is defined.
      instance.model('BlogPost', createSchema());

      const BlogPost = mongoose.model('BlogPost', createSchema());

      expect(BlogPost.collection.name).toBe('blogposts');
    });

    it('should support an unused schema cloned for each instance', () => {
      const kebab = new mongoose.Mongoose();
      const snake = new mongoose.Mongoose();

      kebab.plugin(MongooseCollectionNamingPlugin, {
        namingConvention: NamingConvention.KebabCase,
        mongoose: kebab,
      });
      snake.plugin(MongooseCollectionNamingPlugin, {
        namingConvention: NamingConvention.SnakeCase,
        mongoose: snake,
      });

      const schema = createSchema();
      const KebabPost = kebab.model('BlogPost', schema.clone());
      const SnakePost = snake.model('BlogPost', schema.clone());

      expect(KebabPost.collection.name).toBe('blog-posts');
      expect(SnakePost.collection.name).toBe('blog_posts');
    });
  });

  describe('Instance not selected', () => {
    it('should change the default instance instead of the registering one', () => {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, {
        namingConvention: NamingConvention.KebabCase,
      });

      const SeparatePost = instance.model('BlogPost', createSchema());
      const DefaultPost = mongoose.model('BlogPost', createSchema());

      expect(SeparatePost.collection.name).toBe('blogposts');
      expect(DefaultPost.collection.name).toBe('blog-posts');
    });
  });

  describe('Invalid selected instance', () => {
    const invalidOptionError = /the `mongoose` option/;

    it('should throw when a connection is given instead of an instance', () => {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, {
        mongoose: createConnection(instance),
      });

      const define = () => instance.model('BlogPost', createSchema());

      expect(define).toThrow(TypeError);
      expect(define).toThrow(invalidOptionError);
    });

    it('should throw when null is given as the instance', () => {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, { mongoose: null });

      const define = () => instance.model('BlogPost', createSchema());

      expect(define).toThrow(TypeError);
      expect(define).toThrow(invalidOptionError);
    });

    it('should not change other instances after an invalid value', () => {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, {
        namingConvention: NamingConvention.KebabCase,
        mongoose: null,
      });

      expect(() => instance.model('BlogPost', createSchema())).toThrow(
        invalidOptionError,
      );

      const BlogPost = mongoose.model('BlogPost', createSchema());

      expect(BlogPost.collection.name).toBe('blogposts');
    });
  });
});

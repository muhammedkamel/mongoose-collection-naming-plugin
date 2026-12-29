import { describe, it, expect, afterEach } from 'vitest';
import mongoose from 'mongoose';
import {
  MongooseCollectionNamingPlugin,
  NamingConvention,
  toCollectionName,
} from '../../lib/index';

// Never register the plugin on the default instance in this file: its models
// must keep the names Mongoose gives without the plugin.
describe('toCollectionName', () => {
  const connections: mongoose.Connection[] = [];

  // Collection names are set when a model is defined, so no server is needed.
  function createConnection(
    instance: mongoose.Mongoose = mongoose,
  ): mongoose.Connection {
    const connection = instance.createConnection();

    connections.push(connection);

    return connection;
  }

  function createSchema(
    options: { collection?: string } = {},
    instance: mongoose.Mongoose = mongoose,
  ) {
    return new instance.Schema(
      { title: String },
      { autoCreate: false, autoIndex: false, ...options },
    );
  }

  function createDriverProfileSchema(instance?: mongoose.Mongoose) {
    return createSchema(
      {
        collection: toCollectionName(
          'DriverProfile',
          NamingConvention.KebabCase,
        ),
      },
      instance,
    );
  }

  afterEach(async () => {
    await Promise.all(
      connections.splice(0).map((connection) => connection.close()),
    );
  });

  describe('Computed name', () => {
    it('should use camelCase by default', () => {
      expect(toCollectionName('BlogPost')).toBe('blogPosts');
    });

    it('should use camelCase when the convention is undefined', () => {
      const namingConvention: NamingConvention | undefined = undefined;

      expect(toCollectionName('BlogPost', namingConvention)).toBe('blogPosts');
    });

    it.each([
      [NamingConvention.CamelCase, 'blogPosts'],
      [NamingConvention.SnakeCase, 'blog_posts'],
      [NamingConvention.KebabCase, 'blog-posts'],
      [NamingConvention.PascalCase, 'BlogPosts'],
    ])('should support the %s convention', (namingConvention, expected) => {
      expect(toCollectionName('BlogPost', namingConvention)).toBe(expected);
    });

    it('should use irregular plurals', () => {
      expect(toCollectionName('Person', NamingConvention.SnakeCase)).toBe(
        'people',
      );
    });

    it('should convert model names that contain separators', () => {
      expect(toCollectionName('user_profile', NamingConvention.KebabCase)).toBe(
        'user-profiles',
      );
    });

    it('should start a new word at each capital letter of an acronym', () => {
      expect(toCollectionName('APIKey', NamingConvention.SnakeCase)).toBe(
        'a_p_i_keys',
      );
    });

    it('should equal the name the plugin gives', () => {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, {
        namingConvention: NamingConvention.KebabCase,
        mongoose: instance,
      });

      const DriverProfile = instance.model('DriverProfile', createSchema());

      expect(DriverProfile.collection.name).toBe('driver-profiles');
      expect(
        toCollectionName('DriverProfile', NamingConvention.KebabCase),
      ).toBe(DriverProfile.collection.name);
    });
  });

  // Exact errors: calling a missing export also throws a TypeError that
  // contains the function name.
  describe('Invalid arguments', () => {
    const nameError = new TypeError(
      'toCollectionName: `name` must be a non-empty string.',
    );
    const conventionError = new TypeError(
      'toCollectionName: `namingConvention` must be a NamingConvention value.',
    );

    it('should throw for an empty model name', () => {
      expect(() => toCollectionName('')).toThrow(nameError);
    });

    it('should throw for a missing model name', () => {
      // @ts-expect-error The name is required.
      expect(() => toCollectionName()).toThrow(nameError);
    });

    it('should throw for a model name that is not a string', () => {
      // @ts-expect-error The name must be a string.
      expect(() => toCollectionName(null)).toThrow(nameError);
    });

    it.each(Object.values(NamingConvention))(
      'should throw for a model name that %s converts to an empty string',
      (namingConvention) => {
        expect(() => toCollectionName('\u00a0', namingConvention)).toThrow(
          new TypeError(
            'toCollectionName: `name` must convert to a non-empty collection name.',
          ),
        );
      },
    );

    it('should throw for a misspelled convention', () => {
      // @ts-expect-error The convention must be a NamingConvention value.
      expect(() => toCollectionName('BlogPost', 'kebab-case')).toThrow(
        conventionError,
      );
    });

    it('should throw when null is given as the convention', () => {
      // @ts-expect-error The convention must be a NamingConvention value.
      expect(() => toCollectionName('BlogPost', null)).toThrow(conventionError);
    });
  });

  describe('Invalid input compared with the plugin', () => {
    it('should throw as the plugin does for an unknown convention', () => {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, {
        namingConvention: 'kebab-case',
        mongoose: instance,
      });

      expect(() => instance.model('BlogPost', createSchema())).toThrow(
        TypeError,
      );
      // @ts-expect-error The convention must be a NamingConvention value.
      expect(() => toCollectionName('BlogPost', 'kebab-case')).toThrow(
        TypeError,
      );
    });

    it('should throw as the plugin does for a name that converts to an empty string', () => {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, { mongoose: instance });

      expect(() => instance.model('\u00a0', createSchema())).toThrow(TypeError);
      expect(() => toCollectionName('\u00a0')).toThrow(TypeError);
    });
  });

  describe('Effect on other models', () => {
    it('should not change the naming setting of the default instance', () => {
      const setting = mongoose.pluralize();

      for (const namingConvention of Object.values(NamingConvention)) {
        toCollectionName('BlogPost', namingConvention);
      }

      expect(mongoose.pluralize()).toBe(setting);
    });

    it('should not change the name of a model on another connection', () => {
      const DriverProfile = createConnection().model(
        'DriverProfile',
        createDriverProfileSchema(),
      );
      const AuditEntry = createConnection().model('AuditEntry', createSchema());

      expect(DriverProfile.collection.name).toBe('driver-profiles');
      expect(AuditEntry.collection.name).toBe('auditentries');
    });
  });

  describe('Schema collection option', () => {
    it('should name a model on a connection without the plugin', () => {
      const DriverProfile = createConnection().model(
        'DriverProfile',
        createDriverProfileSchema(),
      );

      expect(DriverProfile.collection.name).toBe('driver-profiles');
    });

    it('should name the same model on a useDb() connection', () => {
      const connection = createConnection();
      const schema = createDriverProfileSchema();

      connection.model('DriverProfile', schema);

      const DriverProfile = connection
        .useDb('tenant_a')
        .model('DriverProfile', schema);

      expect(DriverProfile.collection.name).toBe('driver-profiles');
    });

    it('should name a model on a connection of another instance', () => {
      const DriverProfile = createConnection(new mongoose.Mongoose()).model(
        'DriverProfile',
        createDriverProfileSchema(),
      );

      expect(DriverProfile.collection.name).toBe('driver-profiles');
    });

    it('should win over the convention of the instance', () => {
      const instance = new mongoose.Mongoose();

      instance.plugin(MongooseCollectionNamingPlugin, {
        namingConvention: NamingConvention.SnakeCase,
        mongoose: instance,
      });

      const DriverProfile = instance.model(
        'DriverProfile',
        createDriverProfileSchema(instance),
      );

      expect(DriverProfile.collection.name).toBe('driver-profiles');
    });

    it('should return the existing model for the same schema', () => {
      const connection = createConnection();
      const schema = createDriverProfileSchema();
      const DriverProfile = connection.model('DriverProfile', schema);

      expect(connection.model('DriverProfile', schema)).toBe(DriverProfile);
    });

    it('should keep the overwrite error for a different schema', () => {
      const connection = createConnection();

      connection.model('DriverProfile', createDriverProfileSchema());

      expect(() =>
        connection.model('DriverProfile', createDriverProfileSchema()),
      ).toThrow(mongoose.Error.OverwriteModelError);
    });
  });
});

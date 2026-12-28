import { describe, it, expect, afterEach } from 'vitest';
import mongoose from 'mongoose';
import {
  MongooseCollectionNamingPlugin,
  NamingConvention,
} from '../../lib/index';

// Never register the plugin globally in this file: a global registration
// overrides the convention of a connection.
describe('MongooseCollectionNamingPlugin on a connection', () => {
  const connections: mongoose.Connection[] = [];

  // Collection names are set when a model is defined, so no server is needed.
  function createConnection(): mongoose.Connection {
    const connection = mongoose.createConnection();

    connections.push(connection);

    return connection;
  }

  afterEach(async () => {
    await Promise.all(
      connections.splice(0).map((connection) => connection.close()),
    );
  });

  it('should use camelCase by default', () => {
    const connection = createConnection();

    connection.plugin(MongooseCollectionNamingPlugin);

    const BlogPost = connection.model(
      'BlogPost',
      new mongoose.Schema({ title: String }),
    );

    expect(BlogPost.collection.name).toBe('blogPosts');
  });

  it('should convert model names that contain separators', () => {
    const connection = createConnection();

    connection.plugin(MongooseCollectionNamingPlugin);

    const UserProfile = connection.model(
      'user_profile',
      new mongoose.Schema({ bio: String }),
    );

    expect(UserProfile.collection.name).toBe('userProfiles');
  });

  it('should use the selected convention', () => {
    const connection = createConnection();

    connection.plugin(MongooseCollectionNamingPlugin, {
      namingConvention: NamingConvention.KebabCase,
    });

    const BlogPost = connection.model(
      'BlogPost',
      new mongoose.Schema({ title: String }),
    );

    expect(BlogPost.collection.name).toBe('blog-posts');
  });

  it('should not override explicit collection names', () => {
    const connection = createConnection();

    connection.plugin(MongooseCollectionNamingPlugin);

    const Item = connection.model(
      'Item',
      new mongoose.Schema({ name: String }, { collection: 'My_Items' }),
    );

    expect(Item.collection.name).toBe('My_Items');
  });

  it('should support a schema shared by connections that register the plugin', () => {
    const first = createConnection();
    const second = createConnection();

    first.plugin(MongooseCollectionNamingPlugin);
    second.plugin(MongooseCollectionNamingPlugin);

    const schema = new mongoose.Schema({ title: String });

    expect(first.model('BlogPost', schema).collection.name).toBe('blogPosts');
    expect(second.model('BlogPost', schema).collection.name).toBe('blogPosts');
  });

  it('should support registration on a useDb() connection', () => {
    const connection = createConnection();
    const tenant = connection.useDb('tenant_a');
    // No other test here uses snake_case, so a leftover setting can't pass this.
    const options = { namingConvention: NamingConvention.SnakeCase };

    connection.plugin(MongooseCollectionNamingPlugin, options);
    tenant.plugin(MongooseCollectionNamingPlugin, options);

    const schema = new mongoose.Schema(
      { title: String },
      { autoCreate: false, autoIndex: false },
    );

    // The useDb() connection goes first: it must not rely on the original one.
    expect(tenant.model('BlogPost', schema).collection.name).toBe('blog_posts');
    expect(connection.model('BlogPost', schema).collection.name).toBe(
      'blog_posts',
    );
  });
});

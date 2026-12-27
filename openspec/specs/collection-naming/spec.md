# collection-naming Specification

## Purpose

Defines the collection names Mongoose uses for models when the plugin is registered,
depending on where it is registered and which options it receives.

## Requirements

### Requirement: Registration on a connection
When the plugin is registered on a connection of the default Mongoose instance before
its models are defined, is not registered globally, and uses the same convention on
every connection that registers it, models defined on that connection SHALL use that
convention. This does not cover a model whose schema was already used on a connection
without the plugin.

#### Scenario: Default convention on a connection
- **WHEN** the plugin is registered on a connection without options and the model `BlogPost` is defined on it
- **THEN** its collection is `blogPosts`

#### Scenario: Selected convention on a connection
- **WHEN** the plugin is registered on a connection with the kebab-case convention and the model `BlogPost` is defined on it
- **THEN** its collection is `blog-posts`

#### Scenario: Explicit collection on a connection
- **WHEN** the plugin is registered on a connection and a schema sets `collection` to `My_Items`
- **THEN** the collection is `My_Items`

#### Scenario: Model name with separators on a connection
- **WHEN** the plugin is registered on a connection without options and the model `user_profile` is defined on it
- **THEN** its collection is `userProfiles`

#### Scenario: Schema shared by connections that register the plugin
- **WHEN** the plugin is registered on two connections without options and the model `BlogPost` is defined on both from the same schema
- **THEN** its collection is `blogPosts` on both connections

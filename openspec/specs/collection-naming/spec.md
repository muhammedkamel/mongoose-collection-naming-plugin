# collection-naming Specification

## Purpose

Defines the collection names Mongoose uses for models when the plugin is registered,
depending on where it is registered and which options it receives.

## Requirements

### Requirement: Registration on a connection
When the plugin is registered on a connection of the default Mongoose instance before
its models are defined, its options select no other instance, it is not registered
globally on the default instance, and every connection of the default instance that
registers it uses the same convention, models defined on that connection SHALL use that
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

### Requirement: Registration on a selected Mongoose instance
When the plugin is registered on a Mongoose instance, or on connections of that
instance, and its options select that instance, models defined afterwards SHALL use the
chosen convention. The instance uses one registration level and one convention. This
does not cover a model whose schema was already used on another instance or on a
connection without the plugin.

#### Scenario: Default convention on a selected instance
- **WHEN** the plugin is registered on a separate Mongoose instance with only that instance selected and the model `BlogPost` is defined on it
- **THEN** its collection is `blogPosts`

#### Scenario: Selected convention on a selected instance
- **WHEN** the plugin is registered on a separate Mongoose instance with that instance selected and the kebab-case convention, and the model `BlogPost` is defined on it
- **THEN** its collection is `blog-posts`

#### Scenario: Connection of a selected instance
- **WHEN** the plugin is registered on a connection of a separate Mongoose instance with that instance selected and the kebab-case convention, and the model `BlogPost` is defined on the connection
- **THEN** its collection is `blog-posts`

#### Scenario: Model on a connection of an instance that registers the plugin
- **WHEN** the plugin is registered on a separate Mongoose instance with that instance selected and the kebab-case convention, and the model `BlogPost` is defined on a connection of that instance
- **THEN** its collection is `blog-posts`

#### Scenario: Schema shared by connections of a selected instance
- **WHEN** the plugin is registered on two connections of a separate Mongoose instance with that instance selected and the kebab-case convention, and the model `BlogPost` is defined on both from the same schema
- **THEN** its collection is `blog-posts` on both connections

#### Scenario: Explicit collection on a selected instance
- **WHEN** the plugin is registered with a separate Mongoose instance selected and a schema on it sets `collection` to `My_Items`
- **THEN** the collection is `My_Items`

#### Scenario: Model name with separators on a selected instance
- **WHEN** the plugin is registered on a separate Mongoose instance with only that instance selected and the model `user_profile` is defined on it
- **THEN** its collection is `userProfiles`

#### Scenario: Empty model name on a selected instance
- **WHEN** the plugin is registered with a separate Mongoose instance selected and a model with an empty name is defined on it
- **THEN** the outcome is the same as on the default instance with the same Mongoose version and the same connection state

### Requirement: Instances keep separate conventions
Registering the plugin with a selected Mongoose instance SHALL NOT change the collection
names of models on any other instance, including the default one. This does not cover a
model whose schema was already used on another instance.

#### Scenario: Two instances with different conventions
- **WHEN** one instance is registered and selected with kebab-case, another with snake_case, and the model `BlogPost` is defined on each from its own schema
- **THEN** its collections are `blog-posts` and `blog_posts`

#### Scenario: Default instance without the plugin
- **WHEN** the plugin is registered only on a separate instance, with that instance selected, and the model `BlogPost` is defined on the default instance
- **THEN** its collection is `blogposts`, the name Mongoose gives without the plugin

#### Scenario: Unused schema copied for each instance
- **WHEN** a schema that no model has used is cloned once for each of two instances that select different conventions
- **THEN** each model uses the convention of its own instance

### Requirement: Default instance when none is selected
When its options do not select a Mongoose instance, the plugin SHALL apply the
convention to the default Mongoose instance.

#### Scenario: Instance not given
- **WHEN** the plugin is registered on the default instance with the kebab-case convention and no selected instance, and the model `BlogPost` is defined on it
- **THEN** its collection is `blog-posts`

#### Scenario: Instance given as undefined
- **WHEN** the plugin is registered on the default instance with the kebab-case convention and the selected instance is `undefined`, and the model `BlogPost` is defined on it
- **THEN** its collection is `blog-posts`

#### Scenario: Instance not given on a separate instance
- **WHEN** the plugin is registered only on a separate Mongoose instance with the kebab-case convention and no selected instance, the model `BlogPost` is defined on that instance, and the model `BlogPost` is then defined on the default instance from its own schema
- **THEN** the collection is `blogposts` on the separate instance and `blog-posts` on the default instance

### Requirement: Invalid selected instance
When its options select a value other than `undefined` that has no `pluralize` function,
the plugin SHALL throw an error that names the `mongoose` option when a model is defined
from a schema that has not been used yet, and SHALL NOT change the collection names of
models on any instance.

#### Scenario: Connection given instead of an instance
- **WHEN** the plugin is registered on a separate Mongoose instance with one of its connections given as the selected instance, and the model `BlogPost` is defined on that instance
- **THEN** defining the model throws an error that names the `mongoose` option

#### Scenario: Null given as the instance
- **WHEN** the plugin is registered on a separate Mongoose instance with `null` given as the selected instance, and the model `BlogPost` is defined on it
- **THEN** defining the model throws an error that names the `mongoose` option

#### Scenario: Other instances after an invalid value
- **WHEN** defining a model has failed because of an invalid selected instance, and the model `BlogPost` is defined on the default instance, which does not register the plugin
- **THEN** its collection is `blogposts`, the name Mongoose gives without the plugin

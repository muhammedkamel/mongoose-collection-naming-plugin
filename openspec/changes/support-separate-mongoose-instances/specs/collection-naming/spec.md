# Spec Delta

## ADDED Requirements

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

#### Scenario: Explicit collection on a selected instance
- **WHEN** the plugin is registered with a separate Mongoose instance selected and a schema on it sets `collection` to `My_Items`
- **THEN** the collection is `My_Items`

#### Scenario: Model name with separators on a selected instance
- **WHEN** the plugin is registered on a separate Mongoose instance with only that instance selected and the model `user_profile` is defined on it
- **THEN** its collection is `userProfiles`

#### Scenario: Empty model name on a selected instance
- **WHEN** the plugin is registered with a separate Mongoose instance selected and a model with an empty name is defined on it
- **THEN** the outcome is the same as on the default instance with the same Mongoose version

### Requirement: Instances keep separate conventions
Registering the plugin with a selected Mongoose instance SHALL NOT change the collection
names of models on any other instance, including the default one.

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

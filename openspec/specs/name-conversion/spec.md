# name-conversion Specification

## Purpose

Lets applications and shared libraries compute a collection name in a chosen convention
and use it on their own models, without changing how Mongoose names any other model.

## Requirements

### Requirement: Compute a collection name
The package SHALL export a function that takes a model name and an optional naming
convention and returns the pluralized name in that convention. Without a convention it
SHALL use camelCase.

#### Scenario: Default convention
- **WHEN** the name of the model `BlogPost` is computed without a convention
- **THEN** the result is `blogPosts`

#### Scenario: Each convention
- **WHEN** the name of the model `BlogPost` is computed with camelCase, snake_case, kebab-case, and PascalCase
- **THEN** the results are `blogPosts`, `blog_posts`, `blog-posts`, and `BlogPosts`

#### Scenario: Irregular plural
- **WHEN** the name of the model `Person` is computed with the snake_case convention
- **THEN** the result is `people`

#### Scenario: Model name with separators
- **WHEN** the name of the model `user_profile` is computed with the kebab-case convention
- **THEN** the result is `user-profiles`

#### Scenario: Model name with an acronym
- **WHEN** the name of the model `APIKey` is computed with the snake_case convention
- **THEN** the result is `a_p_i_keys`

### Requirement: Reject an empty or missing name
When the model name is empty, is not a string, or converts to an empty string, computing a
collection name SHALL throw a `TypeError` that names the invalid argument.

#### Scenario: Empty model name
- **WHEN** a collection name is computed for an empty model name
- **THEN** a `TypeError` that names the argument is thrown

#### Scenario: Missing model name
- **WHEN** a JavaScript caller computes a collection name without a model name
- **THEN** a `TypeError` that names the argument is thrown

#### Scenario: Model name that is not a string
- **WHEN** a JavaScript caller computes a collection name with `null` as the model name
- **THEN** a `TypeError` that names the argument is thrown

#### Scenario: Model name that converts to an empty string
- **WHEN** a collection name is computed in any convention for a model name that is only a non-breaking space
- **THEN** a `TypeError` that names the argument is thrown

### Requirement: Reject an unknown convention
When a convention other than `undefined` is given and it is not a supported one, computing
a collection name SHALL throw a `TypeError` that names the invalid argument.

#### Scenario: Misspelled convention
- **WHEN** a JavaScript caller computes the name of the model `BlogPost` with the convention `kebab-case` instead of `KebabCase`
- **THEN** a `TypeError` that names the argument is thrown

#### Scenario: Null given as the convention
- **WHEN** a JavaScript caller computes the name of the model `BlogPost` with `null` as the convention
- **THEN** a `TypeError` that names the argument is thrown

#### Scenario: Convention given as undefined
- **WHEN** the name of the model `BlogPost` is computed with `undefined` as the convention
- **THEN** the result is `blogPosts`

### Requirement: Same name as the plugin
For the same model name and convention, the computed name SHALL equal the collection name
of a model that is defined with the plugin registered and without an explicit collection
name. This does not cover a model name that is empty or converts to an empty string, an
unknown convention, or the names `system.profile` and `system.indexes`, which Mongoose
keeps unchanged.

#### Scenario: Computed name compared with the plugin
- **WHEN** the plugin is registered on a separate Mongoose instance, with that instance selected and the kebab-case convention, and the model `DriverProfile` is defined on it
- **THEN** its collection equals the name computed for `DriverProfile` with the kebab-case convention, `driver-profiles`

### Requirement: No effect on other models
Computing a name SHALL NOT change the collection name of any model, whatever the order in
which names are computed and models are defined.

#### Scenario: Naming setting of the instance
- **WHEN** a name is computed with any convention
- **THEN** the naming setting of the default Mongoose instance is the same as before

#### Scenario: Model on another connection
- **WHEN** a model on one connection uses a computed kebab-case name, and the model `AuditEntry` is then defined on another connection of the same instance without the plugin
- **THEN** the collection of `AuditEntry` is `auditentries`, the name Mongoose gives without the plugin

### Requirement: Computed name as the schema collection
When a schema is created with a computed name as its `collection` option, a model defined
from it SHALL use that collection, whatever convention its Mongoose instance uses. This
does not cover a model defined with an explicit collection argument, or a discriminator,
which uses the collection of its base model.

#### Scenario: Computed name on a connection
- **WHEN** a schema is created with the kebab-case name of `DriverProfile` as its `collection`, and the model `DriverProfile` is defined from it on a connection without the plugin
- **THEN** its collection is `driver-profiles`

#### Scenario: Computed name on a useDb() connection
- **WHEN** the same model is defined from that schema on a connection returned by `useDb()`
- **THEN** its collection is `driver-profiles`

#### Scenario: Schema from another Mongoose instance
- **WHEN** a schema created with one Mongoose instance has the kebab-case name of `DriverProfile` as its `collection`, and the model `DriverProfile` is defined from it on a connection of another instance
- **THEN** its collection is `driver-profiles`

#### Scenario: Instance with another convention
- **WHEN** the plugin is registered on a Mongoose instance with the snake_case convention, and a schema on it sets the kebab-case name of `DriverProfile` as its `collection`
- **THEN** the collection of the model `DriverProfile` is `driver-profiles`

#### Scenario: Model defined again from the same schema
- **WHEN** the model `DriverProfile` is defined twice on one connection from the same schema with a computed `collection`
- **THEN** the second call returns the existing model

#### Scenario: Model defined again from another schema
- **WHEN** the model `DriverProfile` is defined twice on one connection from two different schemas with a computed `collection`
- **THEN** the second call throws Mongoose's overwrite error

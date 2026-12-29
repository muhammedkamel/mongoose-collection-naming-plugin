# Spec Delta

## ADDED Requirements

### Requirement: Reject an unknown convention
When the plugin names a model and its options give a convention other than `undefined` that
is not a supported one, it SHALL throw a `TypeError` that names the `namingConvention`
option.

#### Scenario: Misspelled convention
- **WHEN** the plugin is registered with the convention `kebab-case` instead of `KebabCase`, and the model `BlogPost` is defined
- **THEN** defining the model throws a `TypeError` that names the `namingConvention` option

#### Scenario: Null given as the convention
- **WHEN** the plugin is registered with `null` as the convention, and the model `BlogPost` is defined
- **THEN** defining the model throws a `TypeError` that names the `namingConvention` option

#### Scenario: Convention given as undefined
- **WHEN** the plugin is registered with `undefined` as the convention, and the model `BlogPost` is defined
- **THEN** its collection is `blogPosts`

#### Scenario: Model defined again after the error
- **WHEN** defining the model `BlogPost` has failed because of an unknown convention, and it is defined again from the same schema
- **THEN** defining the model throws the same error

#### Scenario: Explicit collection with an unknown convention
- **WHEN** the plugin is registered with the convention `kebab-case`, and a model is defined from a schema that sets `collection` to `My_Items`
- **THEN** its collection is `My_Items`

### Requirement: Reject a model name that converts to an empty string
When the plugin names a model whose name is empty or converts to an empty string, it SHALL
throw a `TypeError`.

#### Scenario: Model name that converts to an empty string
- **WHEN** the plugin is registered with any supported convention, and a model whose name is only a non-breaking space is defined
- **THEN** defining the model throws a `TypeError` that says the model name must convert to a non-empty collection name

#### Scenario: Empty model name
- **WHEN** the plugin is registered, and a model with an empty name is defined on a connection that is not open
- **THEN** defining the model throws a `TypeError` on every supported Mongoose major

#### Scenario: Explicit collection with a name that converts to an empty string
- **WHEN** the plugin is registered, and a model whose name is only a non-breaking space is defined from a schema that sets `collection` to `My_Items`
- **THEN** its collection is `My_Items`

## MODIFIED Requirements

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
- **THEN** the outcome is the same as on the default instance with the plugin registered, the same Mongoose version and the same connection state

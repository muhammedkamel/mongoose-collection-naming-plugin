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

# Spec Delta

## MODIFIED Requirements

### Requirement: Same name as the plugin
For a model that the plugin names, the computed name for the same model name and convention
SHALL equal its collection name. If the plugin throws for that name or convention,
computing the name SHALL throw a `TypeError` too.

#### Scenario: Computed name compared with the plugin
- **WHEN** the plugin is registered on a separate Mongoose instance, with that instance selected and the kebab-case convention, and the model `DriverProfile` is defined on it
- **THEN** its collection equals the name computed for `DriverProfile` with the kebab-case convention, `driver-profiles`

#### Scenario: Unknown convention compared with the plugin
- **WHEN** the convention `kebab-case` is used to compute the name of the model `BlogPost`, and to register the plugin on a separate Mongoose instance on which `BlogPost` is then defined
- **THEN** both throw a `TypeError`

#### Scenario: Name that converts to an empty string compared with the plugin
- **WHEN** a model name that is only a non-breaking space is used to compute a name, and to define a model on a separate Mongoose instance with the plugin registered
- **THEN** both throw a `TypeError`

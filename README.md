# sfcc-metadata-cli

A companion CLI tool to [b2c-tools](https://github.com/SalesforceCommerceCloud/b2c-tools) for creating SFCC B2C migrations.

## Features

- **Create migrations** with timestamp-based naming for unique, sortable names
- **Generate custom object definitions** with interactive prompts
- **Add site preferences** with automatic group detection
- **Add organization preferences** for instance-wide settings
- **Extend system objects** with custom attributes

## Installation

```bash
npm install sfcc-metadata-cli --save-dev
```

## Usage

```bash
# Using npx
npx sfcc-metadata <command>

# Or add scripts to your package.json
```

### package.json Scripts (Recommended)

Add these scripts to your project's `package.json`:

```json
{
  "scripts": {
    "migration:create": "sfcc-metadata create",
    "migration:custom-object": "sfcc-metadata custom-object",
    "migration:site-preference": "sfcc-metadata site-preference",
    "migration:org-preference": "sfcc-metadata org-preference",
    "migration:system-object": "sfcc-metadata system-object"
  }
}
```

Then run:

```bash
npm run migration:create
npm run migration:custom-object
npm run migration:site-preference
npm run migration:org-preference
npm run migration:system-object
```

### Commands

#### Create Migration

Creates a new migration folder with timestamp-based naming: `YYYYMMDD_HHMMSS_description`

```bash
# Interactive mode
npx sfcc-metadata create

# With description
npx sfcc-metadata create "add order status field"
# Creates: 20251231_143052_add_order_status_field

# Short format (date + sequence)
npx sfcc-metadata create --short "fix shipping"
# Creates: 20251231_01_fix_shipping
```

#### Custom Object Definition

Creates a custom object type definition in the `meta/custom-objecttype-definitions.xml` file.

```bash
# Interactive mode
npx sfcc-metadata custom-object

# Example: Create a custom object for caching
npx sfcc-metadata custom-object \
  --type-id CacheConfig \
  --display-name "Cache Configuration" \
  --key-id cacheKey \
  --storage-scope site
```

#### Site Preference

Creates a site preference attribute in the `meta/system-objecttype-extensions.xml` file.

```bash
# Interactive mode
npx sfcc-metadata site-preference

# Example: Add a boolean preference
npx sfcc-metadata site-preference \
  --attribute-id enableFeatureX \
  --type boolean \
  --default-value false \
  --group "Custom Configs"
```

#### Organization Preference

Creates an organization preference attribute (instance-wide settings) in the `meta/system-objecttype-extensions.xml` file.

```bash
# Interactive mode
npx sfcc-metadata org-preference

# Example: Add an organization-level preference
npx sfcc-metadata org-preference \
  --attribute-id globalApiKey \
  --type string \
  --group "Global Settings"
```

#### System Object Extension

Extends system objects (Order, Product, Customer, etc.) with custom attributes.

```bash
# Interactive mode
npx sfcc-metadata system-object

# Example: Add a custom attribute to Order
npx sfcc-metadata system-object \
  --object-type Order \
  --attribute-id customField \
  --type string \
  --group Order_Custom
```

### Common Options

| Option             | Alias | Description                                            |
| ------------------ | ----- | ------------------------------------------------------ |
| `--migrations-dir` | `-m`  | Path to migrations directory (default: `./migrations`) |
| `--interactive`    | `-i`  | Enable/disable interactive mode                        |
| `--help`           | `-h`  | Show help                                              |

## Migration Naming Convention

### New Format (Recommended)

Migrations use **timestamp-based naming** for guaranteed uniqueness and natural sorting:

| Format                 | Example                            | Description                 |
| ---------------------- | ---------------------------------- | --------------------------- |
| `YYYYMMDD_HHMMSS`      | `20251231_143052`                  | Full timestamp              |
| `YYYYMMDD_HHMMSS_desc` | `20251231_143052_add_order_fields` | With description            |
| `YYYYMMDD_NN_desc`     | `20251231_01_fix_shipping`         | Short format (--short flag) |

**Benefits:**
- ✅ No conflicts - timestamp ensures uniqueness
- ✅ Self-documenting - description in the name
- ✅ Natural sorting - alphabetical order = chronological order
- ✅ Unlimited migrations per day

### Legacy Format

Old migrations using `YY.MM.N` format are still supported and will sort before new migrations.

## Supported Attribute Types

| Type             | Description                  |
| ---------------- | ---------------------------- |
| `string`         | Single-line text             |
| `text`           | Multi-line text              |
| `html`           | HTML content                 |
| `int`            | Integer number               |
| `double`         | Decimal number               |
| `boolean`        | True/False                   |
| `date`           | Date only                    |
| `datetime`       | Date and time                |
| `enum-of-string` | Single/multi-select dropdown |
| `enum-of-int`    | Integer enumeration          |
| `set-of-string`  | Set of strings               |
| `image`          | Image reference              |
| `password`       | Encrypted password           |

## Examples

### Create a Complete Migration

```bash
# 1. Create the migration folder
node tools/migration-helper/index.js create

# 2. Add a custom object
node tools/migration-helper/index.js custom-object

# 3. Add a site preference
node tools/migration-helper/index.js site-preference

# 4. Preview the migration
npm run migrate

# 5. Apply the migration
npm run migrate:apply
```

### Generated XML Examples

#### Custom Object
```xml
<?xml version="1.0" encoding="UTF-8"?>
<metadata xmlns="http://www.demandware.com/xml/impex/metadata/2006-10-31">
    <custom-type type-id="MyCustomObject">
        <display-name xml:lang="x-default">My Custom Object</display-name>
        <staging-mode>source-to-target</staging-mode>
        <storage-scope>site</storage-scope>
        <key-definition attribute-id="key">
            <type>string</type>
            <min-length>0</min-length>
        </key-definition>
        <attribute-definitions>
            <!-- attributes -->
        </attribute-definitions>
        <group-definitions>
            <!-- groups -->
        </group-definitions>
    </custom-type>
</metadata>
```

#### Site Preference
```xml
<?xml version="1.0" encoding="UTF-8"?>
<metadata xmlns="http://www.demandware.com/xml/impex/metadata/2006-10-31">
    <type-extension type-id="SitePreferences">
        <custom-attribute-definitions>
            <attribute-definition attribute-id="myPreference">
                <display-name xml:lang="x-default">My Preference</display-name>
                <type>boolean</type>
                <mandatory-flag>false</mandatory-flag>
                <externally-managed-flag>false</externally-managed-flag>
                <default-value>false</default-value>
            </attribute-definition>
        </custom-attribute-definitions>
        <group-definitions>
            <attribute-group group-id="Custom Configs">
                <!-- existing attributes -->
                <attribute attribute-id="myPreference"/>
            </attribute-group>
        </group-definitions>
    </type-extension>
</metadata>
```

## Integration with b2c-tools

After creating migrations with this tool, use b2c-tools to apply them:

```bash
# Preview migrations
node build/b2c-tools.js import migrate --dry-run

# Apply migrations
node build/b2c-tools.js import migrate
```

## Release Process (for maintainers)

To publish a new version, use `npm version` which automatically:
1. Updates `package.json` version
2. Creates a git commit
3. Creates a git tag

```bash
# Patch release (1.0.0 -> 1.0.1)
npm version patch

# Minor release (1.0.0 -> 1.1.0)
npm version minor

# Major release (1.0.0 -> 2.0.0)
npm version major

# Then push with tags
git push && git push --tags
```

The CI will automatically publish to npm when the tag is pushed.

## License

AGPL-3.0-or-later

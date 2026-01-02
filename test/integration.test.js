/**
 * Integration Tests
 * Tests CLI commands in non-interactive mode and verifies XML output
 */

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const { execSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const TEST_MIGRATIONS_DIR = fs.mkdtempSync(
    path.join(os.tmpdir(), 'sfcc-cli-test-'),
);
const CLI_PATH = path.join(__dirname, '..', 'index.js');

/**
 * Run CLI command and return stdout
 */
const runCLI = (args) => {
    const cmd = `node "${CLI_PATH}" ${args} --migrations-dir "${TEST_MIGRATIONS_DIR}"`;
    return execSync(cmd, {
        encoding: 'utf-8',
        cwd: path.join(__dirname, '..'),
    });
};

/**
 * Clean up test migrations directory
 */
const cleanupTestDir = () => {
    if (fs.existsSync(TEST_MIGRATIONS_DIR)) {
        fs.rmSync(TEST_MIGRATIONS_DIR, { recursive: true, force: true });
    }
};

/**
 * Get the latest migration folder name
 */
const getLatestMigration = () => {
    const dirs = fs
        .readdirSync(TEST_MIGRATIONS_DIR)
        .filter((d) =>
            fs.statSync(path.join(TEST_MIGRATIONS_DIR, d)).isDirectory(),
        )
        .sort();
    return dirs[dirs.length - 1];
};

/**
 * Read file from latest migration
 */
const readMigrationFile = (relativePath) => {
    const migration = getLatestMigration();
    const filePath = path.join(TEST_MIGRATIONS_DIR, migration, relativePath);
    return fs.readFileSync(filePath, 'utf-8');
};

describe('Integration Tests', () => {
    before(() => {
        cleanupTestDir();
        fs.mkdirSync(TEST_MIGRATIONS_DIR, { recursive: true });
    });

    after(() => {
        cleanupTestDir();
    });

    describe('create command', () => {
        it('should create a migration folder with timestamp format', () => {
            runCLI('create test_migration --interactive false');

            const migration = getLatestMigration();
            assert.ok(migration, 'Migration folder should be created');
            assert.match(
                migration,
                /^\d{8}_\d{6}_test_migration$/,
                'Should have timestamp format',
            );
        });

        it('should create a migration folder with short format', () => {
            runCLI('create short_test --short --interactive false');

            const dirs = fs
                .readdirSync(TEST_MIGRATIONS_DIR)
                .filter((d) => d.includes('short_test'))
                .sort();
            const migration = dirs[dirs.length - 1];

            assert.ok(migration, 'Migration folder should be created');
            assert.match(
                migration,
                /^\d{8}_\d{2}_short_test$/,
                'Should have short format',
            );
        });
    });

    describe('custom-object command', () => {
        it('should create custom object XML', () => {
            runCLI(
                'custom-object --type-id TestCustomObj --display-name "Test Custom Object" --key-id testKey --storage-scope site --interactive false',
            );

            const xml = readMigrationFile(
                'meta/custom-objecttype-definitions.xml',
            );

            assert.ok(
                xml.includes('<?xml version="1.0" encoding="UTF-8"?>'),
                'Should have XML header',
            );
            assert.ok(
                xml.includes(
                    'xmlns="http://www.demandware.com/xml/impex/metadata/2006-10-31"',
                ),
                'Should have metadata namespace',
            );
            assert.ok(
                xml.includes('type-id="TestCustomObj"'),
                'Should have correct type-id',
            );
            assert.ok(
                xml.includes(
                    '<display-name xml:lang="x-default">Test Custom Object</display-name>',
                ),
                'Should have display name',
            );
            assert.ok(
                xml.includes('attribute-id="testKey"'),
                'Should have key attribute',
            );
            assert.ok(
                xml.includes('<storage-scope>site</storage-scope>'),
                'Should have storage scope',
            );
        });

        it('should create custom object with organization scope', () => {
            // Create a new migration for this test
            runCLI('create org_scope_test --interactive false');

            runCLI(
                'custom-object --type-id OrgCustomObj --display-name "Org Custom Object" --key-id orgKey --storage-scope organization --interactive false',
            );

            const xml = readMigrationFile(
                'meta/custom-objecttype-definitions.xml',
            );
            assert.ok(
                xml.includes('<storage-scope>organization</storage-scope>'),
                'Should have organization scope',
            );
        });
    });

    describe('site-preference command', () => {
        it('should create site preference XML', () => {
            // Create a new migration for this test
            runCLI('create site_pref_test --interactive false');

            runCLI(
                'site-preference --attribute-id testPref --display-name "Test Preference" --type boolean --group "Test Group" --default-value false --interactive false',
            );

            const xml = readMigrationFile(
                'meta/system-objecttype-extensions.xml',
            );

            assert.ok(
                xml.includes('<?xml version="1.0" encoding="UTF-8"?>'),
                'Should have XML header',
            );
            assert.ok(
                xml.includes('type-extension type-id="SitePreferences"'),
                'Should extend SitePreferences',
            );
            assert.ok(
                xml.includes('attribute-id="testPref"'),
                'Should have attribute-id',
            );
            assert.ok(
                xml.includes(
                    '<display-name xml:lang="x-default">Test Preference</display-name>',
                ),
                'Should have display name',
            );
            assert.ok(
                xml.includes('<type>boolean</type>'),
                'Should have boolean type',
            );
            assert.ok(
                xml.includes('group-id="Test Group"'),
                'Should have group',
            );
            assert.ok(
                xml.includes('<default-value>false</default-value>'),
                'Should have default value',
            );
        });

        it('should create site preference with string type', () => {
            runCLI('create string_pref_test --interactive false');

            runCLI(
                'site-preference --attribute-id stringPref --display-name "String Preference" --type string --group "Custom Config" --interactive false',
            );

            const xml = readMigrationFile(
                'meta/system-objecttype-extensions.xml',
            );
            assert.ok(
                xml.includes('<type>string</type>'),
                'Should have string type',
            );
            assert.ok(
                xml.includes('attribute-id="stringPref"'),
                'Should have correct attribute-id',
            );
        });

        it('should create site preference with enum type', () => {
            runCLI('create enum_pref_test --interactive false');

            runCLI(
                'site-preference --attribute-id enumPref --display-name "Enum Preference" --type enum-of-string --group "Custom Config" --interactive false',
            );

            const xml = readMigrationFile(
                'meta/system-objecttype-extensions.xml',
            );
            assert.ok(
                xml.includes('<type>enum-of-string</type>'),
                'Should have enum-of-string type',
            );
        });
    });

    describe('org-preference command', () => {
        it('should create organization preference XML', () => {
            runCLI('create org_pref_test --interactive false');

            runCLI(
                'org-preference --attribute-id testOrgPref --display-name "Test Org Preference" --type string --group "Global Settings" --interactive false',
            );

            const xml = readMigrationFile(
                'meta/system-objecttype-extensions.xml',
            );

            assert.ok(
                xml.includes(
                    'type-extension type-id="OrganizationPreferences"',
                ),
                'Should extend OrganizationPreferences',
            );
            assert.ok(
                xml.includes('attribute-id="testOrgPref"'),
                'Should have attribute-id',
            );
            assert.ok(
                xml.includes('group-id="Global Settings"'),
                'Should have group',
            );
        });
    });

    describe('system-object command', () => {
        it('should create system object extension XML for Order', () => {
            runCLI('create sys_obj_test --interactive false');

            runCLI(
                'system-object --object-type Order --attribute-id customOrderField --display-name "Custom Order Field" --type string --group Order_Custom --interactive false',
            );

            const xml = readMigrationFile(
                'meta/system-objecttype-extensions.xml',
            );

            assert.ok(
                xml.includes('type-extension type-id="Order"'),
                'Should extend Order',
            );
            assert.ok(
                xml.includes('attribute-id="customOrderField"'),
                'Should have attribute-id',
            );
            assert.ok(
                xml.includes(
                    '<display-name xml:lang="x-default">Custom Order Field</display-name>',
                ),
                'Should have display name',
            );
            assert.ok(
                xml.includes('group-id="Order_Custom"'),
                'Should have group',
            );
        });

        it('should create system object extension XML for Product', () => {
            runCLI('create product_ext_test --interactive false');

            runCLI(
                'system-object --object-type Product --attribute-id customProductField --display-name "Custom Product Field" --type boolean --group Product_Custom --interactive false',
            );

            const xml = readMigrationFile(
                'meta/system-objecttype-extensions.xml',
            );

            assert.ok(
                xml.includes('type-extension type-id="Product"'),
                'Should extend Product',
            );
            assert.ok(
                xml.includes('attribute-id="customProductField"'),
                'Should have attribute-id',
            );
            assert.ok(
                xml.includes('<type>boolean</type>'),
                'Should have boolean type',
            );
        });

        it('should create system object extension with int type', () => {
            runCLI('create int_type_test --interactive false');

            runCLI(
                'system-object --object-type Order --attribute-id orderPriority --display-name "Order Priority" --type int --group Order_Custom --interactive false',
            );

            const xml = readMigrationFile(
                'meta/system-objecttype-extensions.xml',
            );
            assert.ok(xml.includes('<type>int</type>'), 'Should have int type');
        });
    });

    describe('service command', () => {
        it('should create service XML with HTTP type', () => {
            runCLI('create service_test --interactive false');
            const migration = getLatestMigration();

            runCLI(
                `service --service-id TestAPI --url "https://api.example.com" --service-type HTTP --timeout 30000 --interactive false --migration ${migration}`,
            );

            const xml = readMigrationFile('services.xml');

            assert.ok(
                xml.includes('<?xml version="1.0" encoding="UTF-8"?>'),
                'Should have XML header',
            );
            assert.ok(
                xml.includes(
                    'xmlns="http://www.demandware.com/xml/impex/services/2014-09-26"',
                ),
                'Should have services namespace',
            );
            assert.ok(
                xml.includes('service-credential-id="TestAPI"'),
                'Should have credential',
            );
            assert.ok(
                xml.includes('service-profile-id="TestAPI"'),
                'Should have profile',
            );
            assert.ok(
                xml.includes('service-id="TestAPI"'),
                'Should have service-id',
            );
            assert.ok(
                xml.includes('<service-type>HTTP</service-type>'),
                'Should have HTTP type',
            );
            assert.ok(
                xml.includes('<url>https://api.example.com</url>'),
                'Should have URL',
            );
            assert.ok(
                xml.includes('<timeout-millis>30000</timeout-millis>'),
                'Should have timeout',
            );
        });

        it('should create service XML with FTP type', () => {
            runCLI('create ftp_service_test --interactive false');
            const migration = getLatestMigration();

            runCLI(
                `service --service-id TestFTP --url "ftp://ftp.example.com" --service-type FTP --timeout 60000 --interactive false --migration ${migration}`,
            );

            const xml = readMigrationFile('services.xml');

            assert.ok(
                xml.includes('service-id="TestFTP"'),
                'Should have service-id',
            );
            assert.ok(
                xml.includes('<service-type>FTP</service-type>'),
                'Should have FTP type',
            );
            assert.ok(
                xml.includes('<url>ftp://ftp.example.com</url>'),
                'Should have FTP URL',
            );
        });

        it('should create service with user authentication', () => {
            runCLI('create auth_service_test --interactive false');
            const migration = getLatestMigration();

            runCLI(
                `service --service-id AuthAPI --url "https://secure.example.com" --service-type HTTP --user-id apiuser --interactive false --migration ${migration}`,
            );

            const xml = readMigrationFile('services.xml');
            assert.ok(
                xml.includes('<user-id>apiuser</user-id>'),
                'Should have user-id',
            );
        });
    });

    describe('job command', () => {
        it('should create job XML with basic structure', () => {
            runCLI('create job_test --interactive false');
            const migration = getLatestMigration();

            runCLI(
                `job --job-id TestJob --description "Test job description" --site-id RefArch --interactive false --migration ${migration}`,
            );

            const xml = readMigrationFile('jobs.xml');

            assert.ok(
                xml.includes('<?xml version="1.0" encoding="UTF-8"?>'),
                'Should have XML header',
            );
            assert.ok(
                xml.includes(
                    'xmlns="http://www.demandware.com/xml/impex/jobs/2015-07-01"',
                ),
                'Should have jobs namespace',
            );
            assert.ok(xml.includes('job-id="TestJob"'), 'Should have job-id');
            assert.ok(
                xml.includes('<description>Test job description</description>'),
                'Should have description',
            );
            assert.ok(
                xml.includes('site-id="RefArch"'),
                'Should have site-id context',
            );
        });

        it('should create job without site context', () => {
            runCLI('create job_no_site_test --interactive false');
            const migration = getLatestMigration();

            runCLI(
                `job --job-id GlobalJob --description "Global job" --interactive false --migration ${migration}`,
            );

            const xml = readMigrationFile('jobs.xml');
            assert.ok(xml.includes('job-id="GlobalJob"'), 'Should have job-id');
            assert.ok(
                xml.includes('<description>Global job</description>'),
                'Should have description',
            );
        });
    });

    describe('XML structure validation', () => {
        it('should generate well-formed XML with proper indentation', () => {
            runCLI('create xml_validation_test --interactive false');

            runCLI(
                'custom-object --type-id WellFormedObj --key-id key --interactive false',
            );

            const xml = readMigrationFile(
                'meta/custom-objecttype-definitions.xml',
            );

            // Check indentation (4 spaces)
            assert.ok(
                xml.includes('    <custom-type'),
                'Should have proper indentation',
            );
            assert.ok(
                xml.includes('        <display-name'),
                'Should have nested indentation',
            );

            // Check closing tags
            assert.ok(
                xml.includes('</custom-type>'),
                'Should have closing custom-type tag',
            );
            assert.ok(
                xml.includes('</metadata>'),
                'Should have closing metadata tag',
            );
        });

        it('should escape special XML characters', () => {
            runCLI('create xml_escape_test --interactive false');

            // Note: Using characters that need escaping in display name
            runCLI(
                'custom-object --type-id EscapeTest --display-name "Test & Demo" --key-id key --interactive false',
            );

            const xml = readMigrationFile(
                'meta/custom-objecttype-definitions.xml',
            );
            assert.ok(
                xml.includes('Test &amp; Demo'),
                'Should escape ampersand',
            );
        });
    });

    describe('multiple migrations', () => {
        it('should create separate migrations with different attributes', () => {
            // Create first migration with first preference
            runCLI('create migration_one --interactive false');
            const migration1 = getLatestMigration();
            runCLI(
                `site-preference --attribute-id pref1 --type boolean --group "Test Group" --interactive false --migration ${migration1}`,
            );

            // Create second migration with second preference
            runCLI('create migration_two --interactive false');
            const migration2 = getLatestMigration();
            runCLI(
                `site-preference --attribute-id pref2 --type string --group "Test Group" --interactive false --migration ${migration2}`,
            );

            // Check each migration has its attribute
            const dirs = fs.readdirSync(TEST_MIGRATIONS_DIR).sort();
            const xml1 = fs.readFileSync(
                path.join(
                    TEST_MIGRATIONS_DIR,
                    dirs.find((d) => d.includes('migration_one')),
                    'meta/system-objecttype-extensions.xml',
                ),
                'utf-8',
            );
            const xml2 = fs.readFileSync(
                path.join(
                    TEST_MIGRATIONS_DIR,
                    dirs.find((d) => d.includes('migration_two')),
                    'meta/system-objecttype-extensions.xml',
                ),
                'utf-8',
            );

            assert.ok(
                xml1.includes('attribute-id="pref1"'),
                'First migration should have pref1',
            );
            assert.ok(
                xml2.includes('attribute-id="pref2"'),
                'Second migration should have pref2',
            );
        });
    });
});

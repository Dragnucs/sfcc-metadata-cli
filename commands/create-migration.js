/**
 * Create Migration Command
 * Creates a new migration folder with timestamp-based naming convention
 * Format: YYYYMMDD_HHMMSS or YYYYMMDD_HHMMSS_description
 */

const path = require('node:path');
const inquirer = require('inquirer');
const chalk = require('chalk');
const {
    generateMigrationName,
    generateShortMigrationName,
    listMigrations,
    ensureDir,
    getLatestMigration,
} = require('../lib/utils');

module.exports = {
    command: 'create [description]',
    aliases: ['new', 'init'],
    desc: 'Create a new migration folder (format: YYYYMMDD_HHMMSS_description)',
    builder: (yargs) => {
        return yargs
            .positional('description', {
                describe:
                    'Short description for the migration (e.g., "add_order_fields")',
                type: 'string',
            })
            .option('short', {
                alias: 's',
                type: 'boolean',
                default: false,
                description:
                    'Use short format: YYYYMMDD_NN instead of timestamp',
            })
            .option('with-meta', {
                type: 'boolean',
                default: false,
                description: 'Create meta folder structure',
            })
            .option('interactive', {
                alias: 'i',
                type: 'boolean',
                default: false,
                description: 'Interactive mode with prompts',
            });
    },
    handler: async (argv) => {
        const migrationsDir = path.resolve(argv.migrationsDir);

        try {
            let description = argv.description;
            const withMeta = argv.withMeta;
            const useShortFormat = argv.short;

            // List existing migrations
            const existingMigrations = listMigrations(migrationsDir);
            const latestMigration = getLatestMigration(migrationsDir);

            if (existingMigrations.length > 0) {
                console.log(chalk.cyan('\nRecent migrations:'));
                existingMigrations.slice(-5).forEach((m) => {
                    console.log(chalk.gray(`  - ${m}`));
                });
                if (existingMigrations.length > 5) {
                    console.log(
                        chalk.gray(
                            `  ... and ${existingMigrations.length - 5} more`,
                        ),
                    );
                }
                console.log();
            }

            if (argv.interactive || (!description && process.stdin.isTTY)) {
                const answers = await inquirer.prompt([
                    {
                        type: 'input',
                        name: 'description',
                        message:
                            'Migration description (e.g., "add_order_status_field"):',
                        filter: (input) => input.trim(),
                        transformer: (input) => {
                            // Show preview of the sanitized name
                            const sanitized = input
                                .toLowerCase()
                                .replace(/\s+/g, '_')
                                .replace(/[^a-z0-9_]/g, '');
                            return (
                                input +
                                (sanitized !== input
                                    ? chalk.gray(` → ${sanitized}`)
                                    : '')
                            );
                        },
                    },
                ]);

                description = answers.description || description;
            }

            // Generate migration name
            const migrationName = useShortFormat
                ? generateShortMigrationName(migrationsDir, description)
                : generateMigrationName(migrationsDir, description);

            // Check if migration already exists
            const migrationPath = path.join(migrationsDir, migrationName);
            if (existingMigrations.includes(migrationName)) {
                console.error(
                    chalk.red(
                        `\nError: Migration "${migrationName}" already exists`,
                    ),
                );
                process.exit(1);
            }

            // Create migration folder
            ensureDir(migrationPath);
            console.log(chalk.green(`\n✓ Created migration: ${migrationName}`));

            // Create meta folder if requested
            if (withMeta) {
                const metaPath = path.join(migrationPath, 'meta');
                ensureDir(metaPath);
                console.log(chalk.green('✓ Created meta folder'));
            }

            console.log(chalk.cyan(`\nMigration path: ${migrationPath}`));
            console.log(chalk.gray('\nNext steps:'));
            console.log(
                chalk.gray('  - Add XML files to the migration folder'),
            );
            console.log(
                chalk.gray(
                    '  - Use "migration-helper custom-object" to add custom object definitions',
                ),
            );
            console.log(
                chalk.gray(
                    '  - Use "migration-helper site-preference" to add site preferences',
                ),
            );
            console.log(
                chalk.gray('  - Run "npm run migrate" to preview migrations'),
            );
            console.log(
                chalk.gray(
                    '  - Run "npm run migrate:apply" to apply migrations',
                ),
            );
        } catch (error) {
            console.error(chalk.red(`\nError: ${error.message}`));
            process.exit(1);
        }
    },
};

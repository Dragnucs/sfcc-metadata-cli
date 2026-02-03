/**
 * Service Command
 * Creates service definitions (credentials, profiles, and services) in migrations
 */

const path = require('node:path');
const fs = require('node:fs');
const inquirer = require('inquirer');
const chalk = require('chalk');
const {
    listMigrations,
    getLatestMigration,
    ensureDir,
    writeFile,
    resolveMigrationName,
} = require('../lib/utils');
const {
    generateServiceCredential,
    generateServiceProfile,
    generateService,
    generateFullService,
    wrapInServices,
} = require('../lib/templates');

const SERVICE_TYPES = [
    { name: 'HTTP', value: 'HTTP' },
    { name: 'SOAP', value: 'SOAP' },
    { name: 'FTP', value: 'FTP' },
    { name: 'SFTP', value: 'SFTP' },
    { name: 'WebDAV', value: 'WebDAV' },
    { name: 'Generic', value: 'Generic' },
];

module.exports = {
    command: 'service',
    aliases: ['svc', 'srv'],
    desc: 'Create a service definition (credential, profile, and service)',
    builder: (yargs) => {
        return yargs
            .option('migration', {
                alias: 'm',
                type: 'string',
                description:
                    'Target migration folder (uses latest if not specified)',
            })
            .option('service-id', {
                alias: 's',
                type: 'string',
                description: 'Service ID',
            })
            .option('url', {
                alias: 'u',
                type: 'string',
                description: 'Service URL',
            })
            .option('service-type', {
                type: 'string',
                choices: ['HTTP', 'SOAP', 'FTP', 'SFTP', 'WebDAV', 'Generic'],
                default: 'HTTP',
                description: 'Service type',
            })
            .option('timeout', {
                alias: 't',
                type: 'number',
                default: 30000,
                description: 'Timeout in milliseconds',
            })
            .option('user-id', {
                type: 'string',
                description: 'User ID for authentication',
            })
            .option('interactive', {
                alias: 'i',
                type: 'boolean',
                default: true,
                description: 'Interactive mode with prompts',
            });
    },
    handler: async (argv) => {
        const migrationsDir = path.resolve(argv.migrationsDir);

        try {
            const existingMigrations = listMigrations(migrationsDir);

            if (existingMigrations.length === 0) {
                console.log(
                    chalk.yellow(
                        '\nNo migrations found. Creating a new migration first...',
                    ),
                );
                const createCmd = require('./create-migration');
                await createCmd.handler({ ...argv, interactive: true });
                return;
            }

            let config = {
                serviceId: argv.serviceId,
                url: argv.url,
                serviceType: argv.serviceType,
                timeout: argv.timeout,
                userId: argv.userId || '',
                enabled: true,
                commLogEnabled: true,
                mockModeEnabled: false,
                forcePrdEnabled: false,
                rateLimitEnabled: false,
                rateLimitCalls: 0,
                rateLimitMillis: 0,
                cbEnabled: true,
                cbCalls: 0,
                cbMillis: 0,
            };

            let targetMigration = argv.migration
                ? resolveMigrationName(migrationsDir, argv.migration)
                : getLatestMigration(migrationsDir);

            if (argv.interactive) {
                console.log(chalk.cyan('\n=== Service Definition ===\n'));

                // Select target migration
                const migrationAnswer = await inquirer.prompt([
                    {
                        type: 'list',
                        name: 'migration',
                        message: 'Select target migration:',
                        choices: [
                            ...existingMigrations.slice(-10).reverse(),
                            new inquirer.Separator(),
                            {
                                name: '+ Create new migration',
                                value: '__new__',
                            },
                        ],
                        default: targetMigration,
                    },
                ]);

                if (migrationAnswer.migration === '__new__') {
                    const createCmd = require('./create-migration');
                    await createCmd.handler({ ...argv, interactive: true });
                    targetMigration = getLatestMigration(migrationsDir);
                } else {
                    targetMigration = migrationAnswer.migration;
                }

                // Basic info
                const basicInfo = await inquirer.prompt([
                    {
                        type: 'input',
                        name: 'serviceId',
                        message: 'Service ID:',
                        validate: (input) =>
                            input ? true : 'Service ID is required',
                        when: !config.serviceId,
                    },
                    {
                        type: 'input',
                        name: 'url',
                        message: 'Service URL:',
                        validate: (input) => (input ? true : 'URL is required'),
                        when: !config.url,
                    },
                    {
                        type: 'list',
                        name: 'serviceType',
                        message: 'Service type:',
                        choices: SERVICE_TYPES,
                        default: config.serviceType,
                    },
                ]);

                config = { ...config, ...basicInfo };

                // Credential configuration
                console.log(chalk.cyan('\n--- Credential Configuration ---'));
                const credentialInfo = await inquirer.prompt([
                    {
                        type: 'input',
                        name: 'userId',
                        message: 'User ID (leave empty if not needed):',
                        default: config.userId,
                    },
                ]);

                config = { ...config, ...credentialInfo };

                // Profile configuration
                console.log(chalk.cyan('\n--- Profile Configuration ---'));
                const profileInfo = await inquirer.prompt([
                    {
                        type: 'number',
                        name: 'timeout',
                        message: 'Timeout (milliseconds):',
                        default: config.timeout,
                    },
                    {
                        type: 'confirm',
                        name: 'rateLimitEnabled',
                        message: 'Enable rate limiting?',
                        default: config.rateLimitEnabled,
                    },
                ]);

                config = { ...config, ...profileInfo };

                if (config.rateLimitEnabled) {
                    const rateLimitInfo = await inquirer.prompt([
                        {
                            type: 'number',
                            name: 'rateLimitCalls',
                            message: 'Rate limit calls:',
                            default: 0,
                        },
                        {
                            type: 'number',
                            name: 'rateLimitMillis',
                            message: 'Rate limit window (milliseconds):',
                            default: 0,
                        },
                    ]);
                    config = { ...config, ...rateLimitInfo };
                }

                const circuitBreakerInfo = await inquirer.prompt([
                    {
                        type: 'confirm',
                        name: 'cbEnabled',
                        message: 'Enable circuit breaker?',
                        default: config.cbEnabled,
                    },
                ]);

                config = { ...config, ...circuitBreakerInfo };

                if (config.cbEnabled) {
                    const cbInfo = await inquirer.prompt([
                        {
                            type: 'number',
                            name: 'cbCalls',
                            message: 'Circuit breaker calls threshold:',
                            default: 0,
                        },
                        {
                            type: 'number',
                            name: 'cbMillis',
                            message: 'Circuit breaker window (milliseconds):',
                            default: 0,
                        },
                    ]);
                    config = { ...config, ...cbInfo };
                }

                // Service configuration
                console.log(chalk.cyan('\n--- Service Configuration ---'));
                const serviceInfo = await inquirer.prompt([
                    {
                        type: 'confirm',
                        name: 'enabled',
                        message: 'Enable service?',
                        default: config.enabled,
                    },
                    {
                        type: 'confirm',
                        name: 'commLogEnabled',
                        message: 'Enable communication logging?',
                        default: config.commLogEnabled,
                    },
                    {
                        type: 'confirm',
                        name: 'mockModeEnabled',
                        message: 'Enable mock mode?',
                        default: config.mockModeEnabled,
                    },
                    {
                        type: 'confirm',
                        name: 'forcePrdEnabled',
                        message: 'Force production enabled?',
                        default: config.forcePrdEnabled,
                    },
                ]);

                config = { ...config, ...serviceInfo };
            }

            // Generate XML
            const xml = generateFullService(config);

            // Write to file
            const filePath = path.join(
                migrationsDir,
                targetMigration,
                'services.xml',
            );

            ensureDir(path.dirname(filePath));

            // Check if file exists
            if (fs.existsSync(filePath)) {
                // In non-interactive mode, auto-append
                let action = 'append';

                if (argv.interactive) {
                    const response = await inquirer.prompt([
                        {
                            type: 'list',
                            name: 'action',
                            message: `${chalk.yellow('services.xml already exists.')} What would you like to do?`,
                            choices: [
                                {
                                    name: 'Append to existing file',
                                    value: 'append',
                                },
                                { name: 'Overwrite file', value: 'overwrite' },
                                { name: 'Cancel', value: 'cancel' },
                            ],
                        },
                    ]);
                    action = response.action;
                }

                if (action === 'cancel') {
                    console.log(chalk.yellow('\nOperation cancelled.'));
                    console.log(chalk.gray('Generated XML:\n'));
                    console.log(xml);
                    return;
                }

                if (action === 'append') {
                    const existingContent = fs.readFileSync(filePath, 'utf-8');
                    const serviceContent = [
                        generateServiceCredential(config),
                        generateServiceProfile(config),
                        generateService(config),
                    ].join('\n\n');

                    const mergedContent = existingContent.replace(
                        '</services>',
                        `${serviceContent}\n\n</services>`,
                    );
                    writeFile(filePath, mergedContent);
                    console.log(
                        chalk.green(
                            `\n✓ Appended service definition: ${config.serviceId}`,
                        ),
                    );
                    console.log(chalk.cyan(`  File: ${filePath}`));
                    return;
                }
            }

            writeFile(filePath, xml);

            console.log(
                chalk.green(
                    `\n✓ Created service definition: ${config.serviceId}`,
                ),
            );
            console.log(chalk.cyan(`  File: ${filePath}`));
        } catch (error) {
            console.error(chalk.red(`\nError: ${error.message}`));
            process.exit(1);
        }
    },
};

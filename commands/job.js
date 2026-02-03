/**
 * Job Command
 * Creates job definitions in migrations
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
    generateJob,
    generateJobStep,
    wrapInJobs,
} = require('../lib/templates');
const {
    collectAllStepTypes,
    formatStepTypesForChoices,
} = require('../lib/steptypes');

const FLOW_TYPES = [
    { name: 'Simple flow (single site context)', value: 'flow' },
    { name: 'Split flow (multiple sites)', value: 'split' },
];

const TRIGGER_TYPES = [
    { name: 'Run once', value: 'run-once' },
    { name: 'Run recurring', value: 'run-recurring' },
    { name: 'No trigger (manual only)', value: 'none' },
];

const WEEKDAYS = [
    { name: 'Monday', value: 'Monday', checked: true },
    { name: 'Tuesday', value: 'Tuesday', checked: true },
    { name: 'Wednesday', value: 'Wednesday', checked: true },
    { name: 'Thursday', value: 'Thursday', checked: true },
    { name: 'Friday', value: 'Friday', checked: true },
    { name: 'Saturday', value: 'Saturday', checked: true },
    { name: 'Sunday', value: 'Sunday', checked: true },
];

module.exports = {
    command: 'job',
    aliases: ['j'],
    desc: 'Create a job definition',
    builder: (yargs) => {
        return yargs
            .option('migration', {
                alias: 'm',
                type: 'string',
                description:
                    'Target migration folder (uses latest if not specified)',
            })
            .option('job-id', {
                alias: 'j',
                type: 'string',
                description: 'Job ID',
            })
            .option('description', {
                alias: 'd',
                type: 'string',
                description: 'Job description',
            })
            .option('step-id', {
                type: 'string',
                description: 'Step ID',
            })
            .option('step-type', {
                type: 'string',
                description: 'Step type (e.g., custom.MyStep)',
            })
            .option('site-id', {
                type: 'string',
                description: 'Site ID for context',
            })
            .option('cartridges-dir', {
                alias: 'c',
                type: 'string',
                description:
                    'Path to cartridges directory for custom step type discovery',
                default: '.',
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
        const cartridgesDir = path.resolve(argv.cartridgesDir);

        // Collect all available step types
        const stepTypes = collectAllStepTypes(cartridgesDir);
        const stepTypeChoices = formatStepTypesForChoices(stepTypes.all);

        if (stepTypes.custom.length > 0) {
            console.log(
                chalk.gray(
                    `\nFound ${stepTypes.custom.length} custom step type(s) from cartridges`,
                ),
            );
        }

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
                jobId: argv.jobId,
                description: argv.description || '',
                flowType: 'flow',
                siteId: argv.siteId,
                steps: [],
                triggerType: 'none',
                triggerEnabled: false,
            };

            let targetMigration = argv.migration
                ? resolveMigrationName(migrationsDir, argv.migration)
                : getLatestMigration(migrationsDir);

            if (argv.interactive) {
                console.log(chalk.cyan('\n=== Job Definition ===\n'));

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

                // Basic job info
                const basicInfo = await inquirer.prompt([
                    {
                        type: 'input',
                        name: 'jobId',
                        message: 'Job ID:',
                        validate: (input) =>
                            input ? true : 'Job ID is required',
                        when: !config.jobId,
                    },
                    {
                        type: 'input',
                        name: 'description',
                        message: 'Description (optional):',
                        when: !config.description,
                    },
                    {
                        type: 'list',
                        name: 'flowType',
                        message: 'Flow type:',
                        choices: FLOW_TYPES,
                        default: config.flowType,
                    },
                ]);

                config = { ...config, ...basicInfo };

                // Context configuration
                console.log(chalk.cyan('\n--- Context Configuration ---'));
                if (config.flowType === 'flow') {
                    const contextInfo = await inquirer.prompt([
                        {
                            type: 'input',
                            name: 'siteId',
                            message: 'Site ID:',
                            validate: (input) =>
                                input ? true : 'Site ID is required for flow',
                            when: !config.siteId,
                        },
                    ]);
                    config = { ...config, ...contextInfo };
                } else {
                    const splitInfo = await inquirer.prompt([
                        {
                            type: 'confirm',
                            name: 'allStorefrontSites',
                            message: 'Apply to all storefront sites?',
                            default: true,
                        },
                    ]);
                    config = { ...config, ...splitInfo };

                    if (!splitInfo.allStorefrontSites) {
                        const sitesInfo = await inquirer.prompt([
                            {
                                type: 'input',
                                name: 'siteIds',
                                message: 'Site IDs (comma-separated):',
                                filter: (input) =>
                                    input
                                        .split(',')
                                        .map((s) => s.trim())
                                        .filter(Boolean),
                            },
                        ]);
                        config.siteIds = sitesInfo.siteIds;
                    }
                }

                // Steps configuration
                console.log(chalk.cyan('\n--- Steps ---'));
                let addMoreSteps = true;

                while (addMoreSteps) {
                    const stepAnswer = await inquirer.prompt([
                        {
                            type: 'confirm',
                            name: 'addStep',
                            message:
                                config.steps.length === 0
                                    ? 'Add a step?'
                                    : 'Add another step?',
                            default: config.steps.length === 0,
                        },
                    ]);

                    if (!stepAnswer.addStep) {
                        addMoreSteps = false;
                        continue;
                    }

                    const step = await promptForStep(stepTypeChoices);
                    config.steps.push(step);
                    console.log(chalk.green(`  ✓ Added step: ${step.stepId}`));
                }

                // Trigger configuration
                console.log(chalk.cyan('\n--- Trigger Configuration ---'));
                const triggerInfo = await inquirer.prompt([
                    {
                        type: 'list',
                        name: 'triggerType',
                        message: 'Trigger type:',
                        choices: TRIGGER_TYPES,
                        default: config.triggerType,
                    },
                ]);

                config.triggerType = triggerInfo.triggerType;

                if (config.triggerType !== 'none') {
                    const triggerEnabledInfo = await inquirer.prompt([
                        {
                            type: 'confirm',
                            name: 'triggerEnabled',
                            message: 'Enable trigger?',
                            default: false,
                        },
                    ]);
                    config.triggerEnabled = triggerEnabledInfo.triggerEnabled;

                    if (config.triggerType === 'run-once') {
                        const runOnceInfo = await inquirer.prompt([
                            {
                                type: 'input',
                                name: 'triggerDate',
                                message: 'Date (YYYY-MM-DD):',
                                default: new Date().toISOString().split('T')[0],
                            },
                            {
                                type: 'input',
                                name: 'triggerTime',
                                message: 'Time (HH:MM):',
                                default: '12:00',
                            },
                        ]);
                        config = { ...config, ...runOnceInfo };
                    } else if (config.triggerType === 'run-recurring') {
                        const recurringInfo = await inquirer.prompt([
                            {
                                type: 'input',
                                name: 'triggerDateFrom',
                                message: 'Start date (YYYY-MM-DD):',
                                default: new Date().toISOString().split('T')[0],
                            },
                            {
                                type: 'input',
                                name: 'triggerStartTime',
                                message: 'Start time (HH:MM):',
                                default: '00:00',
                            },
                            {
                                type: 'input',
                                name: 'triggerInterval',
                                message: 'Interval (e.g., 1d, 2h, 30m):',
                                default: '1d',
                            },
                            {
                                type: 'checkbox',
                                name: 'triggerWeekdays',
                                message: 'Days of the week:',
                                choices: WEEKDAYS,
                            },
                        ]);
                        config = { ...config, ...recurringInfo };
                    }
                }
            }

            // Generate XML
            const xml = generateJob(config);

            // Write to file
            const filePath = path.join(
                migrationsDir,
                targetMigration,
                'jobs.xml',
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
                            message: `${chalk.yellow('jobs.xml already exists.')} What would you like to do?`,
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
                    const jobContent = generateJobContent(config);

                    const mergedContent = existingContent.replace(
                        '</jobs>',
                        `${jobContent}\n</jobs>`,
                    );
                    writeFile(filePath, mergedContent);
                    console.log(
                        chalk.green(
                            `\n✓ Appended job definition: ${config.jobId}`,
                        ),
                    );
                    console.log(chalk.cyan(`  File: ${filePath}`));
                    return;
                }
            }

            writeFile(filePath, xml);

            console.log(
                chalk.green(`\n✓ Created job definition: ${config.jobId}`),
            );
            console.log(chalk.cyan(`  File: ${filePath}`));
        } catch (error) {
            console.error(chalk.red(`\nError: ${error.message}`));
            process.exit(1);
        }
    },
};

/**
 * Prompts for step configuration
 * @param {Object[]} stepTypeChoices - Array of step type choices for selection
 * @returns {Promise<Object>} Step configuration
 */
async function promptForStep(stepTypeChoices) {
    const step = await inquirer.prompt([
        {
            type: 'input',
            name: 'stepId',
            message: '  Step ID:',
            validate: (input) => (input ? true : 'Step ID is required'),
        },
        {
            type: 'list',
            name: 'stepType',
            message: '  Step type:',
            choices: stepTypeChoices,
            loop: false,
            pageSize: 15,
        },
        {
            type: 'input',
            name: 'description',
            message: '  Description (optional):',
        },
        {
            type: 'confirm',
            name: 'enforceRestart',
            message: '  Enforce restart?',
            default: false,
        },
        {
            type: 'confirm',
            name: 'hasParameters',
            message: '  Add parameters?',
            default: false,
        },
    ]);

    // Handle custom step type input
    if (step.stepType === '__custom__') {
        const customType = await inquirer.prompt([
            {
                type: 'input',
                name: 'stepType',
                message: '  Enter custom step type:',
                validate: (input) => (input ? true : 'Step type is required'),
            },
        ]);
        step.stepType = customType.stepType;
    }

    if (step.hasParameters) {
        step.parameters = [];
        let addMoreParams = true;

        while (addMoreParams) {
            const param = await inquirer.prompt([
                {
                    type: 'input',
                    name: 'name',
                    message: '    Parameter name:',
                    validate: (input) =>
                        input ? true : 'Parameter name is required',
                },
                {
                    type: 'input',
                    name: 'value',
                    message: '    Parameter value:',
                },
            ]);
            step.parameters.push(param);

            const { addMore } = await inquirer.prompt([
                {
                    type: 'confirm',
                    name: 'addMore',
                    message: '    Add another parameter?',
                    default: false,
                },
            ]);
            addMoreParams = addMore;
        }
    }

    return step;
}

/**
 * Generates job content without wrapper (for appending)
 * @param {Object} config - Job configuration
 * @returns {string} Job XML content
 */
function generateJobContent(config) {
    const { generateJobInner } = require('../lib/templates');
    return generateJobInner(config);
}

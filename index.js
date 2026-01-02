#!/usr/bin/env node
/**
 * Migration Helper CLI
 * Companion tool to b2c-tools for creating SFCC migrations
 */

const yargs = require('yargs');
const { hideBin } = require('yargs/helpers');

const createMigrationCommand = require('./commands/create-migration');
const customObjectCommand = require('./commands/custom-object');
const sitePreferenceCommand = require('./commands/site-preference');
const orgPreferenceCommand = require('./commands/org-preference');
const systemObjectCommand = require('./commands/system-object');
const serviceCommand = require('./commands/service');
const jobCommand = require('./commands/job');

yargs(hideBin(process.argv))
    .scriptName('sfcc-metadata-cli')
    .usage('$0 <command> [options]')
    .command(createMigrationCommand)
    .command(customObjectCommand)
    .command(sitePreferenceCommand)
    .command(orgPreferenceCommand)
    .command(systemObjectCommand)
    .command(serviceCommand)
    .command(jobCommand)
    .demandCommand(1, 'You must specify a command')
    .option('migrations-dir', {
        alias: 'm',
        type: 'string',
        description: 'Path to migrations directory',
        default: './migrations',
    })
    .help()
    .alias('h', 'help')
    .version()
    .alias('v', 'version')
    .epilogue('For more information, see the b2c-tools documentation')
    .parse();

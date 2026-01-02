/**
 * Step Types utilities for SFCC Job definitions
 * Handles discovery of custom step types from cartridges and provides native SFCC steps
 */

const fs = require('node:fs');
const path = require('node:path');

/**
 * Native SFCC job step types organized by category
 * Based on official documentation: https://salesforcecommercecloud.github.io/b2c-dev-doc/docs/current/jobstepapi/html/api/jobStepList.html
 */
const NATIVE_STEP_TYPES = [
    // Delta Export Steps
    {
        type: 'CatalogDeltaExport',
        name: 'Catalog Delta Export',
        category: 'Delta Export',
    },
    {
        type: 'CustomerListsDeltaExport',
        name: 'Customer Lists Delta Export',
        category: 'Delta Export',
    },
    {
        type: 'LibraryDeltaExport',
        name: 'Library Delta Export',
        category: 'Delta Export',
    },

    // Active Data Storage Steps
    {
        type: 'DownloadActiveDataFromStorage',
        name: 'Download Active Data From Storage',
        category: 'Active Data',
    },
    {
        type: 'UploadActiveDataToStorage',
        name: 'Upload Active Data To Storage',
        category: 'Active Data',
    },
    {
        type: 'UploadActiveDataBackupToStorage',
        name: 'Upload Active Data Backup To Storage',
        category: 'Active Data',
    },

    // Categorization & Replication Steps
    {
        type: 'ExecuteCategorizationRules',
        name: 'Execute Categorization Rules',
        category: 'Replication',
    },
    {
        type: 'ExecuteDataReplication',
        name: 'Execute Data Replication',
        category: 'Replication',
    },
    {
        type: 'ExecutePreconfiguredCodeReplicationProcess',
        name: 'Execute Preconfigured Code Replication Process',
        category: 'Replication',
    },
    {
        type: 'ExecutePreconfiguredDataReplicationProcess',
        name: 'Execute Preconfigured Data Replication Process',
        category: 'Replication',
    },
    {
        type: 'UndoPreconfiguredCodeReplicationProcess',
        name: 'Undo Preconfigured Code Replication Process',
        category: 'Replication',
    },
    {
        type: 'UndoPreconfiguredDataReplicationProcess',
        name: 'Undo Preconfigured Data Replication Process',
        category: 'Replication',
    },

    // Script/Pipeline Execution Steps
    {
        type: 'ExecutePipeline',
        name: 'Execute Pipeline (deprecated)',
        category: 'System',
    },
    {
        type: 'ExecuteScriptModule',
        name: 'Execute Script Module (deprecated)',
        category: 'System',
    },
    {
        type: 'IncludeStepsFromJob',
        name: 'Include Steps From Job',
        category: 'System',
    },

    // Export Steps
    {
        type: 'ExportABTests',
        name: 'Export AB Tests',
        category: 'Export',
    },
    {
        type: 'ExportAssignments',
        name: 'Export Assignments',
        category: 'Export',
    },
    {
        type: 'ExportCatalog',
        name: 'Export Catalog',
        category: 'Export',
    },
    {
        type: 'ExportContent',
        name: 'Export Content',
        category: 'Export',
    },
    {
        type: 'ExportContentSlots',
        name: 'Export Content Slots',
        category: 'Export',
    },
    {
        type: 'ExportCouponCodes',
        name: 'Export Coupon Codes',
        category: 'Export',
    },
    {
        type: 'ExportCoupons',
        name: 'Export Coupons',
        category: 'Export',
    },
    {
        type: 'ExportCustomerGroups',
        name: 'Export Customer Groups',
        category: 'Export',
    },
    {
        type: 'ExportCustomerList',
        name: 'Export Customer List',
        category: 'Export',
    },
    {
        type: 'ExportCustomers',
        name: 'Export Customers',
        category: 'Export',
    },
    {
        type: 'ExportCustomObjects',
        name: 'Export Custom Objects',
        category: 'Export',
    },
    {
        type: 'ExportFacebookFeed',
        name: 'Export Facebook Feed',
        category: 'Export',
    },
    {
        type: 'ExportGiftCertificates',
        name: 'Export Gift Certificates',
        category: 'Export',
    },
    {
        type: 'ExportInventoryLists',
        name: 'Export Inventory Lists',
        category: 'Export',
    },
    {
        type: 'ExportMetaData',
        name: 'Export Metadata',
        category: 'Export',
    },
    {
        type: 'ExportOrders',
        name: 'Export Orders',
        category: 'Export',
    },
    {
        type: 'ExportPageLocalization',
        name: 'Export Page Localization',
        category: 'Export',
    },
    {
        type: 'ExportPriceBook',
        name: 'Export Price Book',
        category: 'Export',
    },
    {
        type: 'ExportProductLists',
        name: 'Export Product Lists',
        category: 'Export',
    },
    {
        type: 'ExportPromotions',
        name: 'Export Promotions',
        category: 'Export',
    },
    {
        type: 'ExportShippingMethods',
        name: 'Export Shipping Methods',
        category: 'Export',
    },
    {
        type: 'ExportSourceCodeGroups',
        name: 'Export Source Code Groups',
        category: 'Export',
    },
    {
        type: 'ExportStores',
        name: 'Export Stores',
        category: 'Export',
    },
    {
        type: 'ExportTaxTable',
        name: 'Export Tax Table',
        category: 'Export',
    },

    // Import Steps
    {
        type: 'ImportABTests',
        name: 'Import AB Tests',
        category: 'Import',
    },
    {
        type: 'ImportActiveData',
        name: 'Import Active Data',
        category: 'Import',
    },
    {
        type: 'ImportAssignments',
        name: 'Import Assignments',
        category: 'Import',
    },
    {
        type: 'ImportCatalog',
        name: 'Import Catalog',
        category: 'Import',
    },
    {
        type: 'ImportContent',
        name: 'Import Content',
        category: 'Import',
    },
    {
        type: 'ImportContentSlots',
        name: 'Import Content Slots',
        category: 'Import',
    },
    {
        type: 'ImportCouponCodeRedemptions',
        name: 'Import Coupon Code Redemptions',
        category: 'Import',
    },
    {
        type: 'ImportCoupons',
        name: 'Import Coupons',
        category: 'Import',
    },
    {
        type: 'ImportCustomerGroups',
        name: 'Import Customer Groups',
        category: 'Import',
    },
    {
        type: 'ImportCustomerList',
        name: 'Import Customer List',
        category: 'Import',
    },
    {
        type: 'ImportCustomerLists',
        name: 'Import Customer Lists',
        category: 'Import',
    },
    {
        type: 'ImportCustomers',
        name: 'Import Customers',
        category: 'Import',
    },
    {
        type: 'ImportCustomObjects',
        name: 'Import Custom Objects',
        category: 'Import',
    },
    {
        type: 'ImportGiftCertificates',
        name: 'Import Gift Certificates',
        category: 'Import',
    },
    {
        type: 'ImportInventoryLists',
        name: 'Import Inventory Lists',
        category: 'Import',
    },
    {
        type: 'ImportKeyValueMapping',
        name: 'Import Key Value Mapping',
        category: 'Import',
    },
    {
        type: 'ImportPageLocalization',
        name: 'Import Page Localization',
        category: 'Import',
    },
    {
        type: 'ImportPriceBook',
        name: 'Import Price Book',
        category: 'Import',
    },
    {
        type: 'ImportProductLists',
        name: 'Import Product Lists',
        category: 'Import',
    },
    {
        type: 'ImportPromotions',
        name: 'Import Promotions',
        category: 'Import',
    },
    {
        type: 'ImportShippingMethods',
        name: 'Import Shipping Methods',
        category: 'Import',
    },
    {
        type: 'ImportSiteArchive',
        name: 'Import Site Archive',
        category: 'Import',
    },
    {
        type: 'ImportSourceCodeGroups',
        name: 'Import Source Code Groups',
        category: 'Import',
    },
    {
        type: 'ImportStores',
        name: 'Import Stores',
        category: 'Import',
    },
    {
        type: 'ImportTaxTable',
        name: 'Import Tax Table',
        category: 'Import',
    },

    // Site/Search/Cache Steps
    {
        type: 'CreateSitemap',
        name: 'Create Sitemap',
        category: 'Site',
    },
    {
        type: 'SearchReindex',
        name: 'Search Reindex',
        category: 'Search',
    },
    {
        type: 'SiteExport',
        name: 'Site Export',
        category: 'Site',
    },
    {
        type: 'InvalidateCache',
        name: 'Invalidate Cache',
        category: 'Cache',
    },
    {
        type: 'UpdateStorefrontURLs',
        name: 'Update Storefront URLs',
        category: 'Site',
    },
];

/**
 * Finds all steptypes.json files in cartridge directories
 * @param {string} searchPath - Base path to search for cartridges
 * @returns {string[]} Array of steptypes.json file paths
 */
function findStepTypesFiles(searchPath) {
    const steptypesFiles = [];

    // Check for steptypes.json directly in the search path
    const rootSteptypes = path.join(searchPath, 'steptypes.json');
    if (fs.existsSync(rootSteptypes)) {
        steptypesFiles.push(rootSteptypes);
    }

    const searchRecursively = (dir, depth = 0) => {
        if (depth > 5) return; // Limit recursion depth

        try {
            const entries = fs.readdirSync(dir, { withFileTypes: true });

            for (const entry of entries) {
                const fullPath = path.join(dir, entry.name);

                if (entry.isDirectory()) {
                    // Skip node_modules and hidden directories
                    if (
                        entry.name === 'node_modules' ||
                        entry.name.startsWith('.')
                    ) {
                        continue;
                    }

                    // Check if this is a cartridge directory
                    if (entry.name.startsWith('cartridge')) {
                        const steptypesPath = path.join(
                            fullPath,
                            'steptypes.json',
                        );
                        if (fs.existsSync(steptypesPath)) {
                            steptypesFiles.push(steptypesPath);
                        }
                    }

                    // Also check for steptypes.json directly in subdirectories
                    const directSteptypes = path.join(
                        fullPath,
                        'steptypes.json',
                    );
                    if (
                        fs.existsSync(directSteptypes) &&
                        !steptypesFiles.includes(directSteptypes)
                    ) {
                        steptypesFiles.push(directSteptypes);
                    }

                    // Continue searching in subdirectories
                    searchRecursively(fullPath, depth + 1);
                }
            }
        } catch {
            // Ignore permission errors or other issues
        }
    };

    searchRecursively(searchPath);
    return steptypesFiles;
}

/**
 * Parses a steptypes.json file and extracts step type definitions
 * @param {string} filePath - Path to steptypes.json
 * @returns {Object[]} Array of step type objects
 */
function parseStepTypesFile(filePath) {
    try {
        const content = fs.readFileSync(filePath, 'utf-8');
        const json = JSON.parse(content);
        const stepTypes = [];

        // Handle different steptypes.json structures
        const steps = json['step-types']?.['script-module-step'] || [];
        const chunkSteps =
            json['step-types']?.['chunk-script-module-step'] || [];

        const processStep = (step) => {
            const typeId = step['@type-id'];
            if (!typeId) return null;

            // Handle nested parameters structure: parameters.parameters or parameters.parameter
            const params =
                step.parameters?.parameters || step.parameters?.parameter || [];

            // Only add custom. prefix if not already present
            const type = typeId.startsWith('custom.')
                ? typeId
                : `custom.${typeId}`;

            return {
                type,
                name: step.description?.['@xml:lang']
                    ? step.description['#text'] || typeId
                    : step.description || typeId,
                category: 'Custom',
                module: step.module,
                function: step.function,
                parameters: Array.isArray(params) ? params : [params],
                source: path.dirname(filePath),
            };
        };

        for (const step of [...steps, ...chunkSteps]) {
            const parsed = processStep(step);
            if (parsed) {
                stepTypes.push(parsed);
            }
        }

        return stepTypes;
    } catch {
        return [];
    }
}

/**
 * Collects all available step types (native + custom from cartridges)
 * @param {string} searchPath - Base path to search for cartridges
 * @returns {Object} Object containing native and custom step types
 */
function collectAllStepTypes(searchPath) {
    const customSteps = [];
    const seenTypes = new Set();

    // Find and parse all steptypes.json files
    const steptypesFiles = findStepTypesFiles(searchPath);

    for (const file of steptypesFiles) {
        const steps = parseStepTypesFile(file);
        for (const step of steps) {
            if (!seenTypes.has(step.type)) {
                seenTypes.add(step.type);
                customSteps.push(step);
            }
        }
    }

    return {
        native: NATIVE_STEP_TYPES,
        custom: customSteps,
        all: [...NATIVE_STEP_TYPES, ...customSteps],
    };
}

/**
 * Gets step types grouped by category for display
 * @param {Object[]} stepTypes - Array of step type objects
 * @returns {Map<string, Object[]>} Map of category to step types
 */
function groupStepTypesByCategory(stepTypes) {
    const grouped = new Map();

    for (const step of stepTypes) {
        const category = step.category || 'Other';
        if (!grouped.has(category)) {
            grouped.set(category, []);
        }
        grouped.get(category).push(step);
    }

    return grouped;
}

/**
 * Formats step types for inquirer choices
 * @param {Object[]} stepTypes - Array of step type objects
 * @param {boolean} includeCustomInput - Whether to include a custom input option
 * @returns {Object[]} Array of inquirer choice objects
 */
function formatStepTypesForChoices(stepTypes, includeCustomInput = true) {
    const inquirer = require('inquirer');
    const grouped = groupStepTypesByCategory(stepTypes);
    const choices = [];

    // Sort categories: Custom first, then alphabetically
    const sortedCategories = [...grouped.keys()].sort((a, b) => {
        if (a === 'Custom') return -1;
        if (b === 'Custom') return 1;
        return a.localeCompare(b);
    });

    for (const category of sortedCategories) {
        choices.push(new inquirer.Separator(`── ${category} ──`));
        const steps = grouped.get(category);
        for (const step of steps.sort((a, b) => a.name.localeCompare(b.name))) {
            choices.push({
                name: `${step.name} (${step.type})`,
                value: step.type,
                short: step.type,
            });
        }
    }

    if (includeCustomInput) {
        choices.push(new inquirer.Separator('────────────'));
        choices.push({
            name: '✎ Enter custom step type...',
            value: '__custom__',
        });
    }

    return choices;
}

module.exports = {
    NATIVE_STEP_TYPES,
    findStepTypesFiles,
    parseStepTypesFile,
    collectAllStepTypes,
    groupStepTypesByCategory,
    formatStepTypesForChoices,
};

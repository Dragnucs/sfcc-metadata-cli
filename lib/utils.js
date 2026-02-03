/**
 * Utility functions for migration helper
 */

const fs = require('node:fs');
const path = require('node:path');

/**
 * Generates a migration name using timestamp format: YYYYMMDD_HHMMSS
 * This ensures unique, sortable migration names without conflicts.
 * Optionally appends a description: YYYYMMDD_HHMMSS_description
 * @param {string} migrationsDir - Path to migrations directory (unused, kept for compatibility)
 * @param {string} [description] - Optional description to append
 * @returns {string} Migration name
 */
function generateMigrationName(migrationsDir, description) {
    const now = new Date();
    const year = now.getFullYear();
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const day = now.getDate().toString().padStart(2, '0');
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const seconds = now.getSeconds().toString().padStart(2, '0');

    const timestamp = `${year}${month}${day}_${hours}${minutes}${seconds}`;

    if (description) {
        // Sanitize description: lowercase, replace spaces with underscores, remove special chars
        const sanitized = description
            .toLowerCase()
            .replace(/\s+/g, '_')
            .replace(/[^a-z0-9_]/g, '')
            .substring(0, 50); // Limit length
        return `${timestamp}_${sanitized}`;
    }

    return timestamp;
}

/**
 * Generates a short migration name using date only: YYYYMMDD_N
 * Falls back to this format if multiple migrations on same day
 * @param {string} migrationsDir - Path to migrations directory
 * @param {string} [description] - Optional description to append
 * @returns {string} Migration name
 */
function generateShortMigrationName(migrationsDir, description) {
    const now = new Date();
    const year = now.getFullYear();
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const day = now.getDate().toString().padStart(2, '0');
    const datePrefix = `${year}${month}${day}`;

    // Find existing migrations for today
    let todayCount = 0;
    if (fs.existsSync(migrationsDir)) {
        todayCount = fs
            .readdirSync(migrationsDir)
            .filter((name) => name.startsWith(datePrefix)).length;
    }

    const sequence = (todayCount + 1).toString().padStart(2, '0');
    const base = `${datePrefix}_${sequence}`;

    if (description) {
        const sanitized = description
            .toLowerCase()
            .replace(/\s+/g, '_')
            .replace(/[^a-z0-9_]/g, '')
            .substring(0, 50);
        return `${base}_${sanitized}`;
    }

    return base;
}

/**
 * Lists all existing migrations sorted by name (chronological for timestamp format)
 * @param {string} migrationsDir - Path to migrations directory
 * @returns {string[]} Array of migration names
 */
function listMigrations(migrationsDir) {
    if (!fs.existsSync(migrationsDir)) {
        return [];
    }

    return fs
        .readdirSync(migrationsDir)
        .filter((name) => {
            const fullPath = path.join(migrationsDir, name);
            // Match both old format (YY.MM.N) and new format (YYYYMMDD_*)
            return (
                fs.statSync(fullPath).isDirectory() &&
                (/^\d{2}\.\d{2}\.\d+/.test(name) || /^\d{8}_/.test(name))
            );
        })
        .sort(compareMigrationVersions);
}

/**
 * Compares two migration version strings
 * Handles both old format (YY.MM.N) and new format (YYYYMMDD_HHMMSS)
 * @param {string} a - First version
 * @param {string} b - Second version
 * @returns {number} Comparison result
 */
function compareMigrationVersions(a, b) {
    // New timestamp format sorts alphabetically correctly
    // Old format needs special handling
    const isOldFormatA = /^\d{2}\.\d{2}\.\d+/.test(a);
    const isOldFormatB = /^\d{2}\.\d{2}\.\d+/.test(b);

    // Old format migrations come before new format
    if (isOldFormatA && !isOldFormatB) return -1;
    if (!isOldFormatA && isOldFormatB) return 1;

    // Both old format: compare by parts
    if (isOldFormatA && isOldFormatB) {
        const partsA = a.split('.').map((p) => Number.parseInt(p, 10) || 0);
        const partsB = b.split('.').map((p) => Number.parseInt(p, 10) || 0);

        const maxLength = Math.max(partsA.length, partsB.length);
        for (let i = 0; i < maxLength; i++) {
            const numA = partsA[i] || 0;
            const numB = partsB[i] || 0;
            if (numA !== numB) {
                return numA - numB;
            }
        }
        return 0;
    }

    // Both new format: simple string comparison works
    return a.localeCompare(b);
}

/**
 * Ensures a directory exists, creating it if necessary
 * @param {string} dirPath - Path to directory
 */
function ensureDir(dirPath) {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
    }
}

/**
 * Writes content to a file, creating directories as needed
 * @param {string} filePath - Path to file
 * @param {string} content - File content
 */
function writeFile(filePath, content) {
    ensureDir(path.dirname(filePath));
    fs.writeFileSync(filePath, content, 'utf8');
}

/**
 * Reads and parses an existing XML file or returns null
 * @param {string} filePath - Path to XML file
 * @returns {string|null} File content or null
 */
function readXmlFile(filePath) {
    if (fs.existsSync(filePath)) {
        return fs.readFileSync(filePath, 'utf8');
    }
    return null;
}

/**
 * Gets the latest migration folder
 * @param {string} migrationsDir - Path to migrations directory
 * @returns {string|null} Latest migration name or null
 */
function getLatestMigration(migrationsDir) {
    const migrations = listMigrations(migrationsDir);
    return migrations.length > 0 ? migrations[migrations.length - 1] : null;
}

/**
 * Resolves and validates a migration name against existing migrations.
 * @param {string} migrationsDir - Path to migrations directory
 * @param {string} migrationName - Migration name to validate
 * @returns {string} Validated migration name
 */
function resolveMigrationName(migrationsDir, migrationName) {
    const invalidChars = [path.sep, '/', '\\'];
    if (invalidChars.some((char) => migrationName.includes(char))) {
        throw new Error(`Invalid migration name: "${migrationName}"`);
    }

    const migrations = listMigrations(migrationsDir);
    if (!migrations.includes(migrationName)) {
        throw new Error(`Migration "${migrationName}" not found`);
    }

    return migrationName;
}

module.exports = {
    generateMigrationName,
    generateShortMigrationName,
    listMigrations,
    compareMigrationVersions,
    ensureDir,
    writeFile,
    readXmlFile,
    getLatestMigration,
    resolveMigrationName,
};

const { describe, it } = require('node:test');
const assert = require('node:assert');
const {
    compareMigrationVersions,
    generateMigrationName,
} = require('../lib/utils');

describe('compareMigrationVersions', () => {
    it('should sort old format migrations correctly', () => {
        const migrations = ['24.01.2', '24.01.1', '24.02.1', '23.12.1'];
        const sorted = migrations.sort(compareMigrationVersions);
        assert.deepStrictEqual(sorted, [
            '23.12.1',
            '24.01.1',
            '24.01.2',
            '24.02.1',
        ]);
    });

    it('should sort new format migrations correctly', () => {
        const migrations = [
            '20251231_143052',
            '20251231_100000',
            '20251230_235959',
        ];
        const sorted = migrations.sort(compareMigrationVersions);
        assert.deepStrictEqual(sorted, [
            '20251230_235959',
            '20251231_100000',
            '20251231_143052',
        ]);
    });

    it('should place old format before new format', () => {
        const migrations = ['20251231_143052', '24.01.1'];
        const sorted = migrations.sort(compareMigrationVersions);
        assert.deepStrictEqual(sorted, ['24.01.1', '20251231_143052']);
    });

    it('should handle migrations with descriptions', () => {
        const migrations = [
            '20251231_143052_add_fields',
            '20251231_100000_initial',
        ];
        const sorted = migrations.sort(compareMigrationVersions);
        assert.deepStrictEqual(sorted, [
            '20251231_100000_initial',
            '20251231_143052_add_fields',
        ]);
    });
});

describe('generateMigrationName', () => {
    it('should generate timestamp format without description', () => {
        const name = generateMigrationName('./migrations');
        assert.match(name, /^\d{8}_\d{6}$/);
    });

    it('should append sanitized description', () => {
        const name = generateMigrationName('./migrations', 'Add Order Fields');
        assert.match(name, /^\d{8}_\d{6}_add_order_fields$/);
    });

    it('should remove special characters from description', () => {
        const name = generateMigrationName(
            './migrations',
            'Fix bug #123 (urgent!)',
        );
        assert.match(name, /^\d{8}_\d{6}_fix_bug_123_urgent$/);
    });

    it('should truncate long descriptions to 50 characters', () => {
        const longDesc =
            'this is a very long description that should be truncated to fifty characters maximum';
        const name = generateMigrationName('./migrations', longDesc);
        const descPart = name.split('_').slice(2).join('_');
        assert.ok(descPart.length <= 50);
    });
});

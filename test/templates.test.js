const { describe, it } = require('node:test');
const assert = require('node:assert');
const {
    escapeXml,
    wrapInMetadata,
    generateAttributeDefinition,
    XML_HEADER,
    METADATA_NAMESPACE,
} = require('../lib/templates');

describe('escapeXml', () => {
    it('should escape ampersand', () => {
        assert.strictEqual(escapeXml('foo & bar'), 'foo &amp; bar');
    });

    it('should escape less than', () => {
        assert.strictEqual(escapeXml('a < b'), 'a &lt; b');
    });

    it('should escape greater than', () => {
        assert.strictEqual(escapeXml('a > b'), 'a &gt; b');
    });

    it('should escape quotes', () => {
        assert.strictEqual(escapeXml('"hello"'), '&quot;hello&quot;');
    });

    it('should escape apostrophes', () => {
        assert.strictEqual(escapeXml("it's"), 'it&apos;s');
    });

    it('should handle empty string', () => {
        assert.strictEqual(escapeXml(''), '');
    });

    it('should handle null/undefined', () => {
        assert.strictEqual(escapeXml(null), '');
        assert.strictEqual(escapeXml(undefined), '');
    });

    it('should escape multiple special characters', () => {
        assert.strictEqual(
            escapeXml('<tag attr="value">content & more</tag>'),
            '&lt;tag attr=&quot;value&quot;&gt;content &amp; more&lt;/tag&gt;',
        );
    });
});

describe('wrapInMetadata', () => {
    it('should wrap content with XML header and metadata element', () => {
        const content = '    <test>content</test>';
        const result = wrapInMetadata(content);

        assert.ok(result.startsWith(XML_HEADER));
        assert.ok(result.includes(`xmlns="${METADATA_NAMESPACE}"`));
        assert.ok(result.includes(content));
        assert.ok(result.includes('</metadata>'));
    });
});

describe('generateAttributeDefinition', () => {
    it('should generate string attribute definition', () => {
        const xml = generateAttributeDefinition({
            id: 'testAttr',
            displayName: 'Test Attribute',
            type: 'string',
        });

        assert.ok(xml.includes('attribute-id="testAttr"'));
        assert.ok(xml.includes('<type>string</type>'));
        assert.ok(
            xml.includes(
                '<display-name xml:lang="x-default">Test Attribute</display-name>',
            ),
        );
        assert.ok(xml.includes('<min-length>0</min-length>'));
    });

    it('should generate boolean attribute definition', () => {
        const xml = generateAttributeDefinition({
            id: 'isEnabled',
            type: 'boolean',
            defaultValue: 'false',
        });

        assert.ok(xml.includes('<type>boolean</type>'));
        assert.ok(xml.includes('<default-value>false</default-value>'));
    });

    it('should include description when provided', () => {
        const xml = generateAttributeDefinition({
            id: 'testAttr',
            type: 'string',
            description: 'This is a test',
        });

        assert.ok(
            xml.includes(
                '<description xml:lang="x-default">This is a test</description>',
            ),
        );
    });

    it('should set mandatory flag', () => {
        const xml = generateAttributeDefinition({
            id: 'requiredAttr',
            type: 'string',
            mandatory: true,
        });

        assert.ok(xml.includes('<mandatory-flag>true</mandatory-flag>'));
    });

    it('should generate enum attribute with values', () => {
        const xml = generateAttributeDefinition({
            id: 'status',
            type: 'enum-of-string',
            enumValues: [
                { value: 'active', display: 'Active' },
                { value: 'inactive', display: 'Inactive' },
            ],
        });

        assert.ok(xml.includes('<type>enum-of-string</type>'));
        assert.ok(xml.includes('<value>active</value>'));
        assert.ok(
            xml.includes('<display xml:lang="x-default">Active</display>'),
        );
        assert.ok(
            xml.includes('<select-multiple-flag>false</select-multiple-flag>'),
        );
    });
});

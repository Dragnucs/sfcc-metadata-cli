const { describe, it } = require('node:test');
const assert = require('node:assert');
const { mergeSystemObjectExtension } = require('../lib/merge');

const BASE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<metadata xmlns="http://www.demandware.com/xml/impex/metadata/2006-10-31">
</metadata>`;

const EXISTING_TYPE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<metadata xmlns="http://www.demandware.com/xml/impex/metadata/2006-10-31">
    <type-extension type-id="Order">
        <custom-attribute-definitions>
            <attribute-definition attribute-id="existingAttr">
                <type>string</type>
            </attribute-definition>
        </custom-attribute-definitions>
        <group-definitions>
            <attribute-group group-id="Order_Custom">
                <display-name xml:lang="x-default">Order Custom</display-name>
                <attribute attribute-id="existingAttr"/>
            </attribute-group>
        </group-definitions>
    </type-extension>
</metadata>`;

describe('mergeSystemObjectExtension', () => {
    it('should add new type extension to empty metadata', () => {
        const result = mergeSystemObjectExtension(BASE_XML, {
            objectTypeId: 'Order',
            attributeId: 'newAttr',
            displayName: 'New Attribute',
            type: 'string',
            groupId: 'Order_Custom',
        });

        assert.strictEqual(result.typeExtensionExisted, false);
        assert.strictEqual(result.groupExisted, false);
        assert.ok(result.xml.includes('type-extension type-id="Order"'));
        assert.ok(result.xml.includes('attribute-id="newAttr"'));
    });

    it('should merge into existing type extension', () => {
        const result = mergeSystemObjectExtension(EXISTING_TYPE_XML, {
            objectTypeId: 'Order',
            attributeId: 'anotherAttr',
            displayName: 'Another Attribute',
            type: 'boolean',
            groupId: 'Order_Custom',
        });

        assert.strictEqual(result.typeExtensionExisted, true);
        assert.strictEqual(result.groupExisted, true);
        assert.ok(result.xml.includes('attribute-id="existingAttr"'));
        assert.ok(result.xml.includes('attribute-id="anotherAttr"'));
    });

    it('should create new group if not exists', () => {
        const result = mergeSystemObjectExtension(EXISTING_TYPE_XML, {
            objectTypeId: 'Order',
            attributeId: 'newGroupAttr',
            displayName: 'New Group Attr',
            type: 'string',
            groupId: 'Order_NewGroup',
            groupDisplayName: 'New Group',
        });

        assert.strictEqual(result.groupExisted, false);
        assert.ok(result.xml.includes('group-id="Order_NewGroup"'));
    });

    it('should add new type extension for different object type', () => {
        const result = mergeSystemObjectExtension(EXISTING_TYPE_XML, {
            objectTypeId: 'Product',
            attributeId: 'productAttr',
            displayName: 'Product Attribute',
            type: 'string',
            groupId: 'Product_Custom',
        });

        assert.strictEqual(result.typeExtensionExisted, false);
        assert.ok(result.xml.includes('type-extension type-id="Order"'));
        assert.ok(result.xml.includes('type-extension type-id="Product"'));
    });
});

/**
 * XML Merge utilities for SFCC migrations
 * Handles merging new attributes into existing XML files
 */

const fs = require('node:fs');

/**
 * Merges a new attribute definition into an existing system-objecttype-extensions.xml
 * @param {string} existingXml - Existing XML content
 * @param {Object} config - New attribute configuration
 * @returns {{xml: string, groupExisted: boolean, typeExtensionExisted: boolean}} Merged XML content and metadata
 */
function mergeSystemObjectExtension(existingXml, config) {
    const {
        objectTypeId,
        attributeId,
        displayName,
        description,
        type,
        localizable = false,
        mandatory = false,
        externallyManaged = false,
        defaultValue,
        groupId,
        groupDisplayName,
        enumValues = [],
        multiSelect = false,
        minLength = 0,
    } = config;

    let groupExisted = false;
    let typeExtensionExisted = false;

    // Generate the attribute definition XML
    const attrDefXml = generateAttributeDefinitionXml({
        id: attributeId,
        displayName,
        description,
        type,
        localizable,
        mandatory,
        externallyManaged,
        defaultValue,
        enumValues,
        multiSelect,
        minLength,
    });

    // Check if type-extension for this object already exists
    const typeExtRegex = new RegExp(
        `<type-extension type-id="${objectTypeId}">([\\s\\S]*?)</type-extension>`,
    );
    const typeExtMatch = existingXml.match(typeExtRegex);

    if (typeExtMatch) {
        // Type extension exists - merge into it
        typeExtensionExisted = true;
        let typeExtContent = typeExtMatch[1];

        // Add attribute definition
        const attrDefsEndMatch = typeExtContent.match(
            /<\/custom-attribute-definitions>/,
        );
        if (attrDefsEndMatch) {
            typeExtContent = typeExtContent.replace(
                '</custom-attribute-definitions>',
                `${attrDefXml}\n        </custom-attribute-definitions>`,
            );
        } else {
            // No custom-attribute-definitions section, add it
            typeExtContent = `
        <custom-attribute-definitions>
${attrDefXml}
        </custom-attribute-definitions>${typeExtContent}`;
        }

        // Add attribute to group
        const finalGroupId = groupId || `${objectTypeId}_Custom`;
        const groupRegex = new RegExp(
            `<attribute-group group-id="${escapeRegex(finalGroupId)}">([\\s\\S]*?)</attribute-group>`,
        );
        const groupMatch = typeExtContent.match(groupRegex);

        if (groupMatch) {
            // Group exists - add attribute reference
            groupExisted = true;
            const groupContent = groupMatch[1];
            if (!groupContent.includes(`attribute-id="${attributeId}"`)) {
                typeExtContent = typeExtContent.replace(
                    '</attribute-group>',
                    `    <attribute attribute-id="${escapeXml(attributeId)}"/>\n            </attribute-group>`,
                );
            }
        } else {
            // Group doesn't exist - add it
            const groupDefsEndMatch = typeExtContent.match(
                /<\/group-definitions>/,
            );
            const newGroup = `            <attribute-group group-id="${escapeXml(finalGroupId)}">
                <display-name xml:lang="x-default">${escapeXml(groupDisplayName || finalGroupId)}</display-name>
                <attribute attribute-id="${escapeXml(attributeId)}"/>
            </attribute-group>`;

            if (groupDefsEndMatch) {
                typeExtContent = typeExtContent.replace(
                    '</group-definitions>',
                    `${newGroup}\n        </group-definitions>`,
                );
            } else {
                // No group-definitions section
                typeExtContent += `
        <group-definitions>
${newGroup}
        </group-definitions>`;
            }
        }

        // Replace the type extension in the original XML
        const mergedXml = existingXml.replace(
            typeExtRegex,
            `<type-extension type-id="${escapeXml(objectTypeId)}">${typeExtContent}</type-extension>`,
        );
        return { xml: mergedXml, groupExisted, typeExtensionExisted };
    }

    // Type extension doesn't exist - add it before </metadata>
    const finalGroupId2 = groupId || `${objectTypeId}_Custom`;
    const newTypeExt = `    <type-extension type-id="${escapeXml(objectTypeId)}">
        <custom-attribute-definitions>
${attrDefXml}
        </custom-attribute-definitions>
        <group-definitions>
            <attribute-group group-id="${escapeXml(finalGroupId2)}">
                <display-name xml:lang="x-default">${escapeXml(groupDisplayName || finalGroupId2)}</display-name>
                <attribute attribute-id="${escapeXml(attributeId)}"/>
            </attribute-group>
        </group-definitions>
    </type-extension>`;

    const mergedXml = existingXml.replace(
        '</metadata>',
        `${newTypeExt}\n</metadata>`,
    );
    return {
        xml: mergedXml,
        groupExisted: false,
        typeExtensionExisted: false,
    };
}

/**
 * Merges a new custom object type into an existing custom-objecttype-definitions.xml
 * @param {string} existingXml - Existing XML content
 * @param {string} newTypeXml - New custom type XML (inner content only)
 * @returns {string} Merged XML content
 */
function mergeCustomObjectDefinition(existingXml, newTypeXml) {
    // Add before </metadata>
    return existingXml.replace('</metadata>', `${newTypeXml}\n</metadata>`);
}

/**
 * Generates attribute definition XML (without wrapper)
 * @param {Object} attr - Attribute configuration
 * @returns {string} XML string
 */
function generateAttributeDefinitionXml(attr) {
    const {
        id,
        displayName = id,
        description = '',
        type = 'string',
        localizable = false,
        mandatory = false,
        externallyManaged = false,
        defaultValue = null,
        minLength = 0,
        enumValues = [],
        multiSelect = false,
    } = attr;

    let typeSpecificXml = '';

    switch (type) {
        case 'string':
        case 'text':
        case 'html':
        case 'password':
            typeSpecificXml = `
                <min-length>${minLength}</min-length>`;
            break;
        case 'int':
        case 'double':
            if (attr.minValue !== undefined) {
                typeSpecificXml += `
                <min-value>${attr.minValue}</min-value>`;
            }
            if (attr.maxValue !== undefined) {
                typeSpecificXml += `
                <max-value>${attr.maxValue}</max-value>`;
            }
            break;
        case 'enum-of-string':
        case 'enum-of-int':
            typeSpecificXml = `
                <select-multiple-flag>${multiSelect}</select-multiple-flag>
                <value-definitions>
${enumValues
    .map(
        (v) => `                    <value-definition>
                        <display xml:lang="x-default">${v.display || v.value}</display>
                        <value>${v.value}</value>
                    </value-definition>`,
    )
    .join('\n')}
                </value-definitions>`;
            break;
    }

    const defaultValueXml =
        defaultValue !== null
            ? `
                <default-value>${defaultValue}</default-value>`
            : '';

    const descriptionXml = description
        ? `
                <description xml:lang="x-default">${escapeXml(description)}</description>`
        : '';

    return `            <attribute-definition attribute-id="${escapeXml(id)}">
                <display-name xml:lang="x-default">${escapeXml(displayName)}</display-name>${descriptionXml}
                <type>${type}</type>
                <localizable-flag>${localizable}</localizable-flag>
                <mandatory-flag>${mandatory}</mandatory-flag>
                <externally-managed-flag>${externallyManaged}</externally-managed-flag>${typeSpecificXml}${defaultValueXml}
            </attribute-definition>`;
}

/**
 * Escapes special XML characters
 * @param {string} str - String to escape
 * @returns {string} Escaped string
 */
function escapeXml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

/**
 * Escapes special regex characters
 * @param {string} str - String to escape
 * @returns {string} Escaped string
 */
function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
    mergeSystemObjectExtension,
    mergeCustomObjectDefinition,
    generateAttributeDefinitionXml,
    escapeXml,
    escapeRegex,
};

/**
 * XML Templates for SFCC migrations
 */

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8"?>';
const METADATA_NAMESPACE =
    'http://www.demandware.com/xml/impex/metadata/2006-10-31';
const SERVICES_NAMESPACE =
    'http://www.demandware.com/xml/impex/services/2014-09-26';
const JOBS_NAMESPACE = 'http://www.demandware.com/xml/impex/jobs/2015-07-01';

/**
 * Wraps content in metadata root element
 * @param {string} content - Inner XML content
 * @returns {string} Complete XML document
 */
function wrapInMetadata(content) {
    return `${XML_HEADER}
<metadata xmlns="${METADATA_NAMESPACE}">
${content}
</metadata>
`;
}

/**
 * Generates attribute definition XML based on type
 * @param {Object} attr - Attribute configuration
 * @returns {string} XML string
 */
function generateAttributeDefinition(attr) {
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
                <select-multiple-flag>${attr.multiSelect || false}</select-multiple-flag>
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
        case 'set-of-string':
        case 'set-of-int':
        case 'set-of-double':
            break;
        case 'boolean':
            break;
        case 'date':
        case 'datetime':
            break;
        case 'image':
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
 * Generates custom object type definition XML
 * @param {Object} config - Custom object configuration
 * @returns {string} XML document
 */
function generateCustomObjectDefinition(config) {
    const {
        typeId,
        displayName = typeId,
        description = '',
        stagingMode = 'source-to-target',
        storageScope = 'site',
        keyDefinition,
        attributes = [],
        groupId = typeId,
    } = config;

    const keyDef = keyDefinition || {
        id: 'key',
        type: 'string',
        minLength: 0,
    };

    const keyDescriptionXml = keyDef.description
        ? `
            <description xml:lang="x-default">${escapeXml(keyDef.description)}</description>`
        : '';

    const keyDisplayNameXml = keyDef.displayName
        ? `
            <display-name xml:lang="x-default">${escapeXml(keyDef.displayName)}</display-name>`
        : '';

    const descriptionXml = description
        ? `
        <description xml:lang="x-default">${escapeXml(description)}</description>`
        : '';

    const attributeDefinitions =
        attributes.length > 0
            ? `
        <attribute-definitions>
${attributes.map((attr) => generateAttributeDefinition(attr)).join('\n')}
        </attribute-definitions>`
            : '';

    const allAttributeIds = [keyDef.id, ...attributes.map((a) => a.id)];
    const groupAttributes = allAttributeIds
        .map(
            (id) =>
                `                <attribute attribute-id="${escapeXml(id)}"/>`,
        )
        .join('\n');

    return wrapInMetadata(`    <custom-type type-id="${escapeXml(typeId)}">
        <display-name xml:lang="x-default">${escapeXml(displayName)}</display-name>${descriptionXml}
        <staging-mode>${stagingMode}</staging-mode>
        <storage-scope>${storageScope}</storage-scope>
        <key-definition attribute-id="${escapeXml(keyDef.id)}">${keyDisplayNameXml}${keyDescriptionXml}
            <type>${keyDef.type || 'string'}</type>
            <min-length>${keyDef.minLength || 0}</min-length>
        </key-definition>${attributeDefinitions}
        <group-definitions>
            <attribute-group group-id="${escapeXml(groupId)}">
                <display-name xml:lang="x-default">${escapeXml(displayName)}</display-name>
${groupAttributes}
            </attribute-group>
        </group-definitions>
    </custom-type>`);
}

/**
 * Generates system object type extension XML for site preferences
 * @param {Object} config - Site preference configuration
 * @returns {string} XML document
 */
function generateSitePreference(config) {
    const {
        attributeId,
        displayName = attributeId,
        description = '',
        type = 'string',
        mandatory = false,
        externallyManaged = false,
        defaultValue = null,
        groupId = 'Custom',
        groupDisplayName = groupId,
        existingGroupAttributes = [],
        enumValues = [],
        multiSelect = false,
        minLength = 0,
    } = config;

    const attr = {
        id: attributeId,
        displayName,
        description,
        type,
        localizable: false,
        mandatory,
        externallyManaged,
        defaultValue,
        enumValues,
        multiSelect,
        minLength,
    };

    const allAttributes = [...existingGroupAttributes, attributeId];
    const groupAttributes = allAttributes
        .map(
            (id) =>
                `                <attribute attribute-id="${escapeXml(id)}"/>`,
        )
        .join('\n');

    return wrapInMetadata(`    <type-extension type-id="SitePreferences">
        <custom-attribute-definitions>
${generateAttributeDefinition(attr)}
        </custom-attribute-definitions>
        <group-definitions>
            <attribute-group group-id="${escapeXml(groupId)}">
                <display-name xml:lang="x-default">${escapeXml(groupDisplayName)}</display-name>
${groupAttributes}
            </attribute-group>
        </group-definitions>
    </type-extension>`);
}

/**
 * Generates system object type extension XML for organization preferences
 * @param {Object} config - Organization preference configuration
 * @returns {string} XML document
 */
function generateOrgPreference(config) {
    const {
        attributeId,
        displayName = attributeId,
        description = '',
        type = 'string',
        mandatory = false,
        externallyManaged = false,
        defaultValue = null,
        groupId = 'Custom',
        groupDisplayName = groupId,
        existingGroupAttributes = [],
        enumValues = [],
        multiSelect = false,
        minLength = 0,
    } = config;

    const attr = {
        id: attributeId,
        displayName,
        description,
        type,
        localizable: false,
        mandatory,
        externallyManaged,
        defaultValue,
        enumValues,
        multiSelect,
        minLength,
    };

    const allAttributes = [...existingGroupAttributes, attributeId];
    const groupAttributes = allAttributes
        .map(
            (id) =>
                `                <attribute attribute-id="${escapeXml(id)}"/>`,
        )
        .join('\n');

    return wrapInMetadata(`    <type-extension type-id="OrganizationPreferences">
        <custom-attribute-definitions>
${generateAttributeDefinition(attr)}
        </custom-attribute-definitions>
        <group-definitions>
            <attribute-group group-id="${escapeXml(groupId)}">
                <display-name xml:lang="x-default">${escapeXml(groupDisplayName)}</display-name>
${groupAttributes}
            </attribute-group>
        </group-definitions>
    </type-extension>`);
}

/**
 * Generates system object extension XML
 * @param {Object} config - System object extension configuration
 * @returns {string} XML document
 */
function generateSystemObjectExtension(config) {
    const {
        objectTypeId,
        attributeId,
        displayName = attributeId,
        description = '',
        type = 'string',
        mandatory = false,
        externallyManaged = false,
        defaultValue = null,
        groupId,
        groupDisplayName,
        existingGroupAttributes = [],
        enumValues = [],
        multiSelect = false,
        minLength = 0,
        localizable = false,
    } = config;

    const attr = {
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
    };

    const allAttributes = [...existingGroupAttributes, attributeId];
    const groupAttributes = allAttributes
        .map(
            (id) =>
                `                <attribute attribute-id="${escapeXml(id)}"/>`,
        )
        .join('\n');

    const finalGroupId = groupId || `${objectTypeId}_Custom`;
    const finalGroupDisplayName = groupDisplayName || finalGroupId;

    return wrapInMetadata(`    <type-extension type-id="${escapeXml(objectTypeId)}">
        <custom-attribute-definitions>
${generateAttributeDefinition(attr)}
        </custom-attribute-definitions>
        <group-definitions>
            <attribute-group group-id="${escapeXml(finalGroupId)}">
                <display-name xml:lang="x-default">${escapeXml(finalGroupDisplayName)}</display-name>
${groupAttributes}
            </attribute-group>
        </group-definitions>
    </type-extension>`);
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
 * Wraps content in services root element
 * @param {string} content - Inner XML content
 * @returns {string} Complete XML document
 */
function wrapInServices(content) {
    return `${XML_HEADER}
<services xmlns="${SERVICES_NAMESPACE}">

${content}

</services>
`;
}

/**
 * Generates service credential XML
 * @param {Object} config - Service configuration
 * @returns {string} XML string
 */
function generateServiceCredential(config) {
    const { serviceId, url, userId = '' } = config;
    const credentialId = config.credentialId || serviceId;

    return `    <service-credential service-credential-id="${escapeXml(credentialId)}">
        <url>${escapeXml(url)}</url>
        <user-id>${escapeXml(userId)}</user-id>
    </service-credential>`;
}

/**
 * Generates service profile XML
 * @param {Object} config - Service configuration
 * @returns {string} XML string
 */
function generateServiceProfile(config) {
    const {
        serviceId,
        timeout = 30000,
        rateLimitEnabled = false,
        rateLimitCalls = 0,
        rateLimitMillis = 0,
        cbEnabled = true,
        cbCalls = 0,
        cbMillis = 0,
    } = config;
    const profileId = config.profileId || serviceId;

    return `    <service-profile service-profile-id="${escapeXml(profileId)}">
        <timeout-millis>${timeout}</timeout-millis>
        <rate-limit-enabled>${rateLimitEnabled}</rate-limit-enabled>
        <rate-limit-calls>${rateLimitCalls}</rate-limit-calls>
        <rate-limit-millis>${rateLimitMillis}</rate-limit-millis>
        <cb-enabled>${cbEnabled}</cb-enabled>
        <cb-calls>${cbCalls}</cb-calls>
        <cb-millis>${cbMillis}</cb-millis>
    </service-profile>`;
}

/**
 * Generates service XML
 * @param {Object} config - Service configuration
 * @returns {string} XML string
 */
function generateService(config) {
    const {
        serviceId,
        serviceType = 'HTTP',
        enabled = true,
        commLogEnabled = true,
        mockModeEnabled = false,
        forcePrdEnabled = false,
    } = config;
    const profileId = config.profileId || serviceId;
    const credentialId = config.credentialId || serviceId;
    const logPrefix = config.logPrefix || serviceId;

    return `    <service service-id="${escapeXml(serviceId)}">
        <service-type>${serviceType}</service-type>
        <enabled>${enabled}</enabled>
        <log-prefix>${escapeXml(logPrefix)}</log-prefix>
        <comm-log-enabled>${commLogEnabled}</comm-log-enabled>
        <force-prd-enabled>${forcePrdEnabled}</force-prd-enabled>
        <mock-mode-enabled>${mockModeEnabled}</mock-mode-enabled>
        <profile-id>${escapeXml(profileId)}</profile-id>
        <credential-id>${escapeXml(credentialId)}</credential-id>
    </service>`;
}

/**
 * Generates a complete service definition (credential + profile + service)
 * @param {Object} config - Service configuration
 * @returns {string} Complete XML document
 */
function generateFullService(config) {
    const credential = generateServiceCredential(config);
    const profile = generateServiceProfile(config);
    const service = generateService(config);

    return wrapInServices(`${credential}\n\n${profile}\n\n${service}`);
}

/**
 * Wraps content in jobs root element
 * @param {string} content - Inner XML content
 * @returns {string} Complete XML document
 */
function wrapInJobs(content) {
    return `${XML_HEADER}
<jobs xmlns="${JOBS_NAMESPACE}">

${content}

</jobs>
`;
}

/**
 * Generates job step parameters XML
 * @param {Array} parameters - Step parameters
 * @returns {string} XML string
 */
function generateStepParameters(parameters) {
    if (!parameters || parameters.length === 0) {
        return '<parameters/>';
    }

    const params = parameters
        .map(
            (p) =>
                `                    <parameter name="${escapeXml(p.name)}">${escapeXml(p.value)}</parameter>`,
        )
        .join('\n');

    return `<parameters>\n${params}\n                </parameters>`;
}

/**
 * Generates job step XML
 * @param {Object} step - Step configuration
 * @returns {string} XML string
 */
function generateJobStep(step) {
    const {
        stepId,
        stepType,
        description = '',
        enforceRestart = false,
        parameters = [],
    } = step;

    const descriptionXml = description
        ? `<description>${escapeXml(description)}</description>`
        : '<description/>';

    return `            <step step-id="${escapeXml(stepId)}" type="${escapeXml(stepType)}" enforce-restart="${enforceRestart}">
                ${descriptionXml}
                ${generateStepParameters(parameters)}
            </step>`;
}

/**
 * Generates job trigger XML
 * @param {Object} config - Job configuration
 * @returns {string} XML string
 */
function generateJobTrigger(config) {
    const { triggerType, triggerEnabled = false } = config;

    if (triggerType === 'none' || !triggerType) {
        return '    <triggers/>';
    }

    if (triggerType === 'run-once') {
        const date =
            config.triggerDate || new Date().toISOString().split('T')[0];
        const time = config.triggerTime || '12:00';
        return `    <triggers>
        <run-once enabled="${triggerEnabled}">
            <date>${date}Z</date>
            <time>${time}:00.000Z</time>
        </run-once>
    </triggers>`;
    }

    if (triggerType === 'run-recurring') {
        const dateFrom =
            config.triggerDateFrom || new Date().toISOString().split('T')[0];
        const startTime = config.triggerStartTime || '00:00';
        const interval = config.triggerInterval || '1d';
        const weekdays = config.triggerWeekdays || [
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday',
        ];

        const weekdaysXml = weekdays
            .map((day) => `                        <weekday>${day}</weekday>`)
            .join('\n');

        return `    <triggers>
        <run-recurring enabled="${triggerEnabled}">
            <recurrence>
                <date-from>${dateFrom}Z</date-from>
                <start-time>${startTime}:00.000Z</start-time>
                <interval>${interval}</interval>
                <day-of-week>
${weekdaysXml}
                </day-of-week>
            </recurrence>
        </run-recurring>
    </triggers>`;
    }

    return '    <triggers/>';
}

/**
 * Generates job inner content (without wrapper)
 * @param {Object} config - Job configuration
 * @returns {string} XML string
 */
function generateJobInner(config) {
    const {
        jobId,
        description = '',
        flowType = 'flow',
        siteId,
        steps = [],
        allStorefrontSites = false,
        siteIds = [],
    } = config;

    const descriptionXml = description
        ? `<description>${escapeXml(description)}</description>`
        : '<description/>';

    const stepsXml =
        steps.length > 0
            ? steps.map((step) => generateJobStep(step)).join('\n')
            : '';

    let flowXml;
    if (flowType === 'split') {
        const templateId = `template_${jobId}`;
        const contextsContent = allStorefrontSites
            ? '<all-storefront-sites/>'
            : siteIds
                  .map((id) => `<context site-id="${escapeXml(id)}"/>`)
                  .join('\n                ');

        flowXml = `    <split sequential="false">
        <contexts template-ref="${templateId}">
            ${contextsContent}
        </contexts>
        <flow-template template-id="${templateId}">
${stepsXml}
        </flow-template>
    </split>`;
    } else {
        flowXml = `    <flow>
        <context site-id="${escapeXml(siteId)}"/>
${stepsXml}
    </flow>`;
    }

    const triggerXml = generateJobTrigger(config);

    return `    <job job-id="${escapeXml(jobId)}">
        ${descriptionXml}
        <parameters/>
    ${flowXml}
        <rules/>
    ${triggerXml}
    </job>`;
}

/**
 * Generates a complete job definition
 * @param {Object} config - Job configuration
 * @returns {string} Complete XML document
 */
function generateJob(config) {
    return wrapInJobs(generateJobInner(config));
}

module.exports = {
    XML_HEADER,
    METADATA_NAMESPACE,
    SERVICES_NAMESPACE,
    JOBS_NAMESPACE,
    wrapInMetadata,
    wrapInServices,
    wrapInJobs,
    generateAttributeDefinition,
    generateCustomObjectDefinition,
    generateSitePreference,
    generateOrgPreference,
    generateSystemObjectExtension,
    generateServiceCredential,
    generateServiceProfile,
    generateService,
    generateFullService,
    generateJobStep,
    generateJobTrigger,
    generateJobInner,
    generateJob,
    escapeXml,
};

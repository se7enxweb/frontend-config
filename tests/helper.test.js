/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const assert = require('node:assert/strict');
const path = require('path');
const { test } = require('node:test');
const { createProject, load } = require('./support/project');

const FILE = 'admin-ui/file.js';

[
    ['default vendor folder', { [`vendor/se7enxweb/${FILE}`]: '', [`vendor/ibexa/${FILE}`]: '' }, `vendor/se7enxweb/${FILE}`],
    ['package of the second vendor', { [`vendor/ibexa/${FILE}`]: '', 'composer.json': '{}' }, `vendor/ibexa/${FILE}`],
    ['missing package', {}, `vendor/se7enxweb/${FILE}`],
    [
        'own vendor folder',
        { 'composer.json': '{"config": {"vendor-dir": "lib/php"}}', [`lib/php/se7enxweb/${FILE}`]: '' },
        `lib/php/se7enxweb/${FILE}`,
    ],
].forEach(([name, files, expected]) => {
    test(name, () => {
        const root = createProject(files);

        assert.equal(load('helpers/get-ibexa-bundle-filepath')(FILE), path.join(root, expected));
    });
});

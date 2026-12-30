/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const assert = require('node:assert/strict');
const path = require('path');
const { createRequire } = require('module');
const { beforeEach, test } = require('node:test');
const { PACKAGE_ROOT, createProject, load } = require('./support/project');

let root;
let requireFromProject;

beforeEach(() => {
    root = createProject(
        {
            'internals.js': "module.exports = { name: 'internals' };",
            'libs.js': "module.exports = [{ name: 'libs' }];",
            'richtext.js': "module.exports = () => ({ name: 'richtext' });",
        },
        {
            'ibexa.webpack.internal.config.js': ['internals.js'],
            'ibexa.webpack.libs.config.js': ['libs.js'],
            'ibexa.webpack.richtext.config.js': ['richtext.js'],
        },
    );
    requireFromProject = createRequire(path.join(root, 'webpack.config.js'));
    load('package.json');
});

test('every public path can be loaded by name', () => {
    const load = (name) => requireFromProject(`@ibexa/frontend-config/${name}`);

    ['get-configs', 'ibexa'].forEach((name) => assert.equal(typeof load(`webpack-config/${name}`), 'function'));
    assert.deepEqual(Object.keys(load('webpack-config/manager')), ['add', 'replace', 'remove']);
    ['internals', 'libs', 'richtext'].forEach((name) => assert.deepEqual(load(`webpack-config/${name}`), [{ name }]));
    assert.equal(typeof load('helpers/get-ibexa-bundle-filepath'), 'function');
    assert.equal(load('package.json').license, 'GPL-2.0-or-later');
    assert.equal(load('webpack-config/manager.js'), load('webpack-config/manager'));
});

test('every file in the root gives the same as its module', () => {
    const pairs = {
        'ibexa.webpack.ibexa.configs': 'ibexa',
        'ibexa.webpack.internals.configs': 'internals',
        'ibexa.webpack.libs.configs': 'libs',
        'ibexa.webpack.richtext.configs': 'richtext',
        'ibexa.webpack.all.configs': 'all',
        'ibexa.webpack.configs': 'get-configs',
        'ibexa.webpack.config.manager': 'manager',
    };

    Object.entries(pairs).forEach(([file, name]) => {
        const expected = requireFromProject(`@ibexa/frontend-config/webpack-config/${name}`);

        assert.equal(require(path.join(PACKAGE_ROOT, `${file}.js`)), expected);
        assert.equal(require(path.join(PACKAGE_ROOT, file)), expected);
        assert.equal(requireFromProject(`@ibexa/frontend-config/${file}.js`), expected);
        assert.equal(requireFromProject(`@ibexa/frontend-config/${file}`), expected);
    });
});

test('internal modules stay closed', () => {
    assert.throws(() => requireFromProject('@ibexa/frontend-config/lib/minimizers'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
});

test('all gives the ibexa function first, then richtext, internals and libs', () => {
    const [ibexa, ...others] = load('webpack-config/all');

    assert.equal(typeof ibexa, 'function');
    assert.deepEqual(others, [{ name: 'richtext' }, { name: 'internals' }, { name: 'libs' }]);
});

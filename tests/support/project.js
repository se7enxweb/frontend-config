/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const PACKAGE_ROOT = path.resolve(__dirname, '../..');
const LISTS = [
    'ibexa.config.js',
    'ibexa.config.setup.js',
    'ibexa.config.manager.js',
    'ibexa.webpack.internal.config.js',
    'ibexa.webpack.libs.config.js',
    'ibexa.webpack.richtext.config.js',
];

const linkNodeModules = (root) => {
    const source = path.join(PACKAGE_ROOT, 'node_modules');
    const target = path.join(root, 'node_modules');

    fs.mkdirSync(path.join(target, '@ibexa'), { recursive: true });
    fs.readdirSync(source).forEach((name) => fs.symlinkSync(path.join(source, name), path.join(target, name)));
    fs.symlinkSync(PACKAGE_ROOT, path.join(target, '@ibexa/frontend-config'));
};

/**
 * Creates a project in a temporary folder and makes it the current directory.
 *
 * @param {Object<string, string>} files contents by relative path
 * @param {Object<string, string[]>} lists items of the files in var/encore/ by file name; the others are empty
 *
 * @returns {string} root folder of the project
 */
const createProject = (files = {}, lists = {}) => {
    const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'frontend-config-')));
    const listFiles = LISTS.map((name) => [
        `var/encore/${name}`,
        `module.exports = ${JSON.stringify((lists[name] ?? []).map((item) => path.join(root, item)))};`,
    ]);

    Object.entries({ 'package.json': '{}', ...Object.fromEntries(listFiles), ...files }).forEach(([name, content]) => {
        fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
        fs.writeFileSync(path.join(root, name), content);
    });

    linkNodeModules(root);
    process.chdir(root);

    return root;
};

/**
 * Loads a module of this package again, so that it reads the project created last.
 */
const load = (modulePath) => {
    Object.keys(require.cache)
        .filter((key) => key.startsWith(PACKAGE_ROOT) && !key.includes('node_modules') && key !== __filename)
        .forEach((key) => delete require.cache[key]);

    return require(path.join(PACKAGE_ROOT, modulePath));
};

module.exports = { PACKAGE_ROOT, createProject, load };

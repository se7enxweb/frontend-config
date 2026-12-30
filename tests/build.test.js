/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { beforeEach, test } = require('node:test');
const { createProject } = require('./support/project');

const createSmallConfig = (name) => `module.exports = (Encore) => {
    Encore.setOutputPath('public/assets/${name}/build').setPublicPath('/assets/${name}/build')
        .disableSingleRuntimeChunk().addEntry('${name}-js', [require('path').resolve('small.js')]);
    const config = Encore.getWebpackConfig();
    config.name = '${name}';
    return config;
};`;

let root;

beforeEach(() => {
    root = createProject(
        {
            'tsconfig.json': '{"compilerOptions": {"strict": true, "target": "es2022", "module": "esnext", "moduleResolution": "bundler", "jsx": "react"}}',
            'unused.ts': 'const broken: number = "text";',
            'small.js': 'window.small = true;',
            'greeting.ts': 'export const greet = (name: string): string => `Hello ${name}`;',
            'view.js': "import React from 'react'; import { greet } from './greeting'; window.view = <p>{greet('Encore')}</p>;",
            'plain.css': '.plain { background: url(/bundles/none/plain.png); }',
            'style.scss': "$color: red; .styled { color: $color; background: url('/bundles/none/styled.png'); }",
            'entries.js': `const path = require('path');
                module.exports = (Encore) => {
                    Encore.addEntry('view-js', [path.resolve('view.js')]);
                    Encore.addEntry('style-css', [path.resolve('style.scss'), path.resolve('plain.css')]);
                };`,
            'internals.js': createSmallConfig('internals'),
            'libs.js': createSmallConfig('libs'),
            'richtext.js': createSmallConfig('richtext'),
        },
        {
            'ibexa.config.js': ['entries.js'],
            'ibexa.webpack.internal.config.js': ['internals.js'],
            'ibexa.webpack.libs.config.js': ['libs.js'],
            'ibexa.webpack.richtext.config.js': ['richtext.js'],
        },
    );
});

const build = (name, environment = {}, extension = '.js') =>
    execFileSync(
        process.execPath,
        [
            'node_modules/@symfony/webpack-encore/bin/encore.js',
            'production',
            '--config',
            `./node_modules/@ibexa/frontend-config/ibexa.webpack.${name}.configs${extension}`,
        ],
        { cwd: root, encoding: 'utf8', env: { ...process.env, ...environment } },
    );

const readBuild = (name, entry, type) => {
    const folder = path.join(root, 'public/assets', name, 'build');
    const { entrypoints } = JSON.parse(fs.readFileSync(path.join(folder, 'entrypoints.json'), 'utf8'));

    return entrypoints[entry][type].map((file) => fs.readFileSync(path.join(root, 'public', file), 'utf8')).join('');
};

const assertIbexaBuild = () => {
    const styles = readBuild('ibexa', 'style-css', 'css');

    assert.match(readBuild('ibexa', 'view-js', 'js'), /React\.createElement|\.createElement\("p"/);
    assert.match(styles, /url\(\/bundles\/none\/plain\.png\)/);
    assert.match(styles, /url\(\/bundles\/none\/styled\.png\)/);
};

test('the ibexa build', () => {
    build('ibexa', { IBEXA_ENCORE_MINIMIZER_PARALLEL: '0' });
    assertIbexaBuild();
});

['internals', 'libs', 'richtext'].forEach((name) => {
    test(`the ${name} build`, () => {
        build(name, { IBEXA_ENCORE_MINIMIZER_PARALLEL: '1' });
        assert.match(readBuild(name, `${name}-js`, 'js'), /small/);
    });
});

test('all builds in one run', () => {
    build('all', {}, '');
    assertIbexaBuild();
    ['internals', 'libs', 'richtext'].forEach((name) => assert.match(readBuild(name, `${name}-js`, 'js'), /small/));
    assert.deepEqual(
        Object.keys(JSON.parse(fs.readFileSync(path.join(root, 'public/assets/ibexa/build/entrypoints.json'), 'utf8')).entrypoints),
        ['view-js', 'style-css'],
    );
});

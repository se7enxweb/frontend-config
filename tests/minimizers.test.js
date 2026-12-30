/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const assert = require('node:assert/strict');
const { afterEach, test } = require('node:test');
const Encore = require('@symfony/webpack-encore');
const { createProject, load } = require('./support/project');

const VARIABLE = 'IBEXA_ENCORE_MINIMIZER_PARALLEL';

Encore.configureRuntimeEnvironment('production');

const buildWith = (value) => {
    if (value !== undefined) {
        process.env[VARIABLE] = value;
    }

    createProject({
        'app.js': '',
        'config.js': `module.exports = (Encore) => Encore
            .setOutputPath('public/').setPublicPath('/').disableSingleRuntimeChunk().addEntry('app', './app.js').getWebpackConfig();`,
        'plain.js': "module.exports = { name: 'plain' };",
    });

    const [config, plain] = load('webpack-config/get-configs')(Encore, ['./config.js', './plain.js']);

    assert.deepEqual(plain, { name: 'plain' });

    return config.optimization.minimizer
        .filter((plugin) => ['TerserPlugin', 'CssMinimizerPlugin'].includes(plugin.constructor.name))
        .map((plugin) => plugin.options.parallel);
};

afterEach(() => delete process.env[VARIABLE]);

[
    [undefined, true],
    ['', true],
    ['  ', true],
    ['0', false],
    ['2', 2],
].forEach(([value, expected]) => {
    test(`${JSON.stringify(value) ?? 'no'} limit`, () => assert.deepEqual(buildWith(value), [expected, expected]));
});

['-1', '1.5', 'x'].forEach((value) => {
    test(`the limit ${value} is refused`, () => {
        assert.throws(
            () => buildWith(value),
            (error) => error.message.includes(VARIABLE) && error.message.includes(`"${value}"`),
        );
    });
});

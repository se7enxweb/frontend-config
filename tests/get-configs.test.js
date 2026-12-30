/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createProject, load } = require('./support/project');

const createEncore = () => {
    const calls = [];

    return { calls, reset: () => calls.push('reset'), build: (name) => (calls.push(name), { name }) };
};

test('one configuration, an array and a function become one flat list', () => {
    const Encore = createEncore();

    createProject({
        'array.js': "module.exports = [{ name: 'one' }, { name: 'two' }];",
        'function.js': "module.exports = (Encore) => Encore.build('three');",
        'list.js': "module.exports = (Encore) => [Encore.build('four')];",
        'single.js': "module.exports = { name: 'five' };",
    });

    const configs = load('webpack-config/get-configs')(Encore, ['array.js', './function.js', './list.js', './single.js']);

    assert.deepEqual(configs, [{ name: 'one' }, { name: 'two' }, { name: 'three' }, { name: 'four' }, { name: 'five' }]);
    assert.deepEqual(Encore.calls, ['reset', 'reset', 'three', 'reset', 'four', 'reset']);
});

test('a module without a configuration is an error that names the file', () => {
    createProject({ 'nothing.js': 'module.exports = () => {};', 'text.js': "module.exports = ['text'];" });

    const getConfigs = load('webpack-config/get-configs');

    assert.throws(() => getConfigs(createEncore(), ['./nothing.js']), /nothing\.js/);
    assert.throws(() => getConfigs(createEncore(), ['./text.js']), /text\.js/);
});

/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const assert = require('node:assert/strict');
const path = require('path');
const { beforeEach, test } = require('node:test');
const Encore = require('@symfony/webpack-encore');
const { createProject, load } = require('./support/project');

const FILES = {
    'one.js': '',
    'two.js': '',
    'setup.js': "module.exports = (Encore) => { global.calls.push(['setup', Encore]); };",
    'entries.js': `module.exports = (Encore) => {
        global.calls.push(['entries', Encore]);
        Encore.addEntry('one', [require('path').resolve('one.js')]);
    };`,
    'manager.js': `module.exports = (config, manager) => {
        global.calls.push(['manager', config, manager]);
        manager.add({ ibexaConfig: config, entryName: 'one', newItems: [require('path').resolve('two.js')] });
    };`,
};
const LISTS = {
    'ibexa.config.setup.js': ['setup.js'],
    'ibexa.config.js': ['entries.js'],
    'ibexa.config.manager.js': ['manager.js'],
};

const getCssLoaders = (config, extension) =>
    config.module.rules
        .filter(({ test: pattern, oneOf }) => oneOf && pattern.test(`file.${extension}`))
        .flatMap(({ oneOf }) => oneOf)
        .map(({ resourceQuery, use }) => ({
            isModule: Boolean(resourceQuery),
            options: use.find(({ loader }) => loader.includes('css-loader')).options,
        }));

let root;

beforeEach(() => {
    global.calls = [];
    delete process.env.NODE_ENV;
    Encore.clearRuntimeEnvironment();
    root = createProject(FILES, LISTS);
});

test('base settings and entries', () => {
    const config = load('webpack-config/ibexa')();

    assert.equal(config.name, 'ibexa');
    assert.deepEqual(config.entry.one, [path.join(root, 'one.js'), path.join(root, 'two.js')]);
    assert.equal(config.output.path, path.join(root, 'public/assets/ibexa/build'));
    assert.equal(config.output.publicPath, '/assets/ibexa/build/');
    assert.equal(config.optimization.runtimeChunk, 'single');
    assert.deepEqual(config.externals, [
        {
            react: 'React',
            'react-dom': 'ReactDOM',
            moment: 'moment',
            'popper.js': 'Popper',
            alloyeditor: 'AlloyEditor',
            'prop-types': 'PropTypes',
        },
    ]);
});

test('setup, entries, modify and manager are called in this order', () => {
    const config = load('webpack-config/ibexa')((encore) => global.calls.push(['modify', encore]));

    assert.deepEqual(
        global.calls.map(([name]) => name),
        ['setup', 'entries', 'modify', 'manager'],
    );
    global.calls.slice(0, 3).forEach(([, encore]) => assert.equal(encore, Encore));
    assert.equal(global.calls[3][1], config);
    assert.deepEqual(Object.keys(global.calls[3][2]), ['add', 'replace', 'remove']);
});

test('NODE_ENV chooses the environment only if none is set', () => {
    process.env.NODE_ENV = 'production';
    assert.equal(load('webpack-config/ibexa')().mode, 'production');

    Encore.configureRuntimeEnvironment('dev');
    assert.equal(load('webpack-config/ibexa')().mode, 'development');
    assert.equal(process.env.NODE_ENV, 'production');
});

test('an empty NODE_ENV gets the environment of Encore', () => {
    load('webpack-config/ibexa')();
    assert.equal(process.env.NODE_ENV, 'development');

    Encore.clearRuntimeEnvironment();
    Encore.configureRuntimeEnvironment('production');
    process.env.NODE_ENV = '';
    load('webpack-config/ibexa')();
    assert.equal(process.env.NODE_ENV, 'production');

    process.env.NODE_ENV = 'test';
    load('webpack-config/ibexa')();
    assert.equal(process.env.NODE_ENV, 'test');
});

test('TypeScript reads tsconfig.json of the project', () => {
    const config = load('webpack-config/ibexa')();
    const { use } = config.module.rules.find(({ test: pattern }) => pattern?.test('file.ts'));
    const { options } = use.find(({ loader }) => loader.includes('ts-loader'));

    assert.equal(options.configFile, path.join(root, 'tsconfig.json'));
    assert.equal(options.onlyCompileBundledFiles, true);
});

test('an alias of the project wins over that of a bundle', () => {
    createProject({ 'setup.js': "module.exports = (Encore) => Encore.addAliases({ '@admin': '/bundle', '@other': '/other' });" }, {
        'ibexa.config.setup.js': ['setup.js'],
    });

    const { resolve } = load('webpack-config/ibexa')((encore) =>
        encore.addEntry('main', './main.js').addAliases({ '@admin': '/project' }),
    );

    assert.deepEqual(resolve.alias, { '@admin': '/project', '@other': '/other' });
});

test('the environment object of webpack is ignored', () => {
    assert.equal(load('webpack-config/ibexa')({ production: true }).name, 'ibexa');
});

const assertUrls = (config) => {
    ['css', 'scss'].forEach((extension) => {
        const loaders = getCssLoaders(config, extension);

        assert.equal(loaders.length, 2);
        loaders.forEach(({ isModule, options }) => {
            assert.equal(options.url, isModule ? undefined : false);
            assert.equal(Boolean(options.modules), isModule);
        });
    });
};

test('css-loader leaves addresses alone, but not in CSS modules', () => {
    assertUrls(load('webpack-config/ibexa')());
});

test('the position of the rules does not matter', () => {
    const config = load('webpack-config/ibexa')((encore) => {
        const getWebpackConfig = encore.getWebpackConfig.bind(encore);

        encore.getWebpackConfig = () => {
            delete encore.getWebpackConfig;

            const webpackConfig = getWebpackConfig();
            webpackConfig.module.rules.unshift({ test: /\.txt$/, type: 'asset/source' });

            return webpackConfig;
        };
    });

    assert.equal(config.module.rules[0].type, 'asset/source');
    assertUrls(config);
});

test('a configuration without css-loader is an error', () => {
    assert.throws(() => load('lib/css-urls')({ module: { rules: [{ test: /\.css$/, use: ['style-loader'] }] } }), /\.css files/);
});

test('Encore is clean afterwards', () => {
    load('webpack-config/ibexa')();

    const config = Encore.setOutputPath('public/').setPublicPath('/').disableSingleRuntimeChunk().addEntry('next', './one.js').getWebpackConfig();

    assert.deepEqual(Object.keys(config.entry), ['next']);
    assert.equal(config.optimization.runtimeChunk, undefined);
});

test('a missing list is an error that names the file', () => {
    process.chdir(path.join(root, 'var'));

    assert.throws(
        () => load('webpack-config/ibexa')(),
        (error) => error.message.includes(path.join(root, 'var/var/encore/ibexa.config.setup.js')) && error.message.includes('Symfony cache'),
    );
    assert.throws(() => load('webpack-config/libs'), /ibexa\.webpack\.libs\.config\.js/);
});

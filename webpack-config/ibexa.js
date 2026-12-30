/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const path = require('path');
const configManager = require('./manager');
const keepCssUrls = require('../lib/css-urls');
const getEncore = require('../lib/encore');
const limitMinimizers = require('../lib/minimizers');
const readProjectList = require('../lib/project-list');

const EXTERNALS = {
    react: 'React',
    'react-dom': 'ReactDOM',
    moment: 'moment',
    'popper.js': 'Popper',
    alloyeditor: 'AlloyEditor',
    'prop-types': 'PropTypes',
};

const applyBaseSettings = (Encore) => {
    Encore.setOutputPath('public/assets/ibexa/build')
        .setPublicPath('/assets/ibexa/build')
        .addExternals(EXTERNALS)
        .enableSassLoader()
        .enableTypeScriptLoader((options) => {
            options.configFile = path.resolve('tsconfig.ibexa.json');
            options.onlyCompileBundledFiles = true;
        })
        .enableReactPreset((options) => {
            options.runtime = 'classic';
        })
        .enableSingleRuntimeChunk();
};

const callEach = (fileName, ...parameters) => {
    readProjectList(fileName).forEach((filePath) => require(filePath)(...parameters));
};

/**
 * Builds the webpack configuration of the administration interface.
 *
 * Encore is not reset at the start, so a project may prepare it. It is reset at the end.
 *
 * @param {function(object): void} [modify] gets Encore after all bundles have added their entries;
 *                                          webpack may pass its environment object here, it is ignored
 *
 * @returns {object}
 */
module.exports = (modify) => {
    const Encore = getEncore();

    applyBaseSettings(Encore);

    callEach('ibexa.config.setup.js', Encore);
    callEach('ibexa.config.js', Encore);

    if (typeof modify === 'function') {
        modify(Encore);
    }

    const config = Encore.getWebpackConfig();

    config.name = 'ibexa';
    keepCssUrls(config);
    limitMinimizers(config);
    callEach('ibexa.config.manager.js', config, configManager);

    Encore.reset();

    return config;
};

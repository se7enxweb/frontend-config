/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const path = require('path');
const limitMinimizers = require('../lib/minimizers');

const isConfig = (value) => typeof value === 'object' && value !== null;

/**
 * Collects the webpack configurations of a list of modules. A module exports one configuration,
 * an array of them, or a function that gets Encore and returns either.
 *
 * @param {object} Encore
 * @param {string[]} configPaths
 *
 * @returns {object[]}
 */
module.exports = (Encore, configPaths) =>
    configPaths.flatMap((configPath) => {
        Encore.reset();

        const exported = require(path.resolve(configPath));
        const configs = [typeof exported === 'function' ? exported(Encore) : exported].flat();

        if (!configs.every(isConfig)) {
            throw new Error(`The file "${configPath}" does not give a webpack configuration.`);
        }

        return configs.map(limitMinimizers);
    });

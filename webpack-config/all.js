/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const getIbexaConfig = require('./ibexa');
const internals = require('./internals');
const libs = require('./libs');
const richtext = require('./richtext');
const getEncore = require('../lib/encore');

/**
 * webpack calls this function after the other configurations have been made,
 * so whatever they left in Encore has to go first.
 */
const getCleanIbexaConfig = () => {
    getEncore().reset();

    return getIbexaConfig();
};

module.exports = [getCleanIbexaConfig, ...richtext, ...internals, ...libs];

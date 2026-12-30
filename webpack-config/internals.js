/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const getConfigs = require('./get-configs');
const getEncore = require('../lib/encore');
const readProjectList = require('../lib/project-list');

module.exports = getConfigs(getEncore(), readProjectList('ibexa.webpack.internal.config.js'));

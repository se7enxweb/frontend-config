/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const fs = require('fs');
const path = require('path');

const VENDORS = ['se7enxweb', 'ibexa'];

const getVendorFolder = () => {
    const composerFile = path.resolve('composer.json');
    const composer = fs.existsSync(composerFile) ? JSON.parse(fs.readFileSync(composerFile, 'utf8')) : {};

    return path.resolve(composer.config?.['vendor-dir'] ?? 'vendor');
};

/**
 * Gives the absolute path of a file in one of the packages of Exponential Platform.
 *
 * @param {string} file for example "admin-ui/src/bundle/Resources/public/js/scripts/helpers/text.helper.js"
 *
 * @returns {string}
 */
module.exports = (file) => {
    const candidates = VENDORS.map((vendor) => path.join(getVendorFolder(), vendor, file));

    return candidates.find((candidate) => fs.existsSync(candidate)) ?? candidates[0];
};

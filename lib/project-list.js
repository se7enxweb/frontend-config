/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Reads one of the lists the administration interface writes into var/encore/ of the project.
 *
 * @param {string} fileName
 *
 * @returns {string[]} absolute file paths
 */
module.exports = (fileName) => {
    const filePath = path.resolve('var', 'encore', fileName);

    if (!fs.existsSync(filePath)) {
        throw new Error(
            `The file "${filePath}" does not exist. Build the Symfony cache first (php bin/console cache:clear) and run Encore from the root folder of the project.`,
        );
    }

    return require(filePath).map((item) => path.resolve(item));
};

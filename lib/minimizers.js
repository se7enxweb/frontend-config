/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const VARIABLE = 'IBEXA_ENCORE_MINIMIZER_PARALLEL';
const MINIMIZERS = ['TerserPlugin', 'CssMinimizerPlugin'];

/**
 * @returns {number|false|null} number of processes, false for none, null to keep the default
 */
const readLimit = () => {
    const value = (process.env[VARIABLE] ?? '').trim();

    if (value === '') {
        return null;
    }

    if (!/^\d+$/.test(value)) {
        throw new Error(`The environment variable ${VARIABLE} must be a whole number of 0 or above, "${value}" given.`);
    }

    return Number(value) || false;
};

/**
 * Limits the number of processes the JavaScript and CSS minimizers may start.
 *
 * @param {object} config webpack configuration, changed in place
 *
 * @returns {object} the same configuration
 */
module.exports = (config) => {
    const limit = readLimit();

    if (limit === null) {
        return config;
    }

    (config.optimization?.minimizer ?? [])
        .filter((plugin) => MINIMIZERS.includes(plugin?.constructor?.name))
        .forEach((plugin) => {
            plugin.options.parallel = limit;
        });

    return config;
};

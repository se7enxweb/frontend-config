/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const Encore = require('@symfony/webpack-encore');

/**
 * Gives Encore, ready for use. The encore program chooses the environment itself; when a configuration
 * is loaded by another program, NODE_ENV decides. An empty NODE_ENV gets the choice of Encore, for the tools
 * that read it, for example Babel.
 *
 * @returns {object}
 */
module.exports = () => {
    if (!Encore.isRuntimeEnvironmentConfigured()) {
        Encore.configureRuntimeEnvironment(process.env.NODE_ENV === 'production' ? 'production' : 'dev');
    }

    process.env.NODE_ENV ||= Encore.isProduction() ? 'production' : 'development';

    return Encore;
};

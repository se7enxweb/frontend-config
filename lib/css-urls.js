/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const EXTENSIONS = ['css', 'scss'];

const findCssLoaders = (rule) => {
    const loaders = Array.isArray(rule.use) ? rule.use : [];
    const nestedRules = rule.oneOf ?? [];

    return [
        ...loaders.filter(({ loader }) => /[\\/]css-loader[\\/]|^css-loader$/.test(loader ?? '')),
        ...nestedRules.flatMap(findCssLoaders),
    ];
};

/**
 * Tells css-loader to leave url() alone. The style sheets of the bundles name images and fonts
 * by their public address, which is not the address of a file. CSS modules keep their setting.
 *
 * @param {object} config webpack configuration, changed in place
 */
module.exports = (config) => {
    EXTENSIONS.forEach((extension) => {
        const loaders = config.module.rules
            .filter((rule) => rule?.test instanceof RegExp && rule.test.test(`file.${extension}`))
            .flatMap(findCssLoaders)
            .filter(({ options }) => !options?.modules);

        if (loaders.length === 0) {
            throw new Error(`The webpack configuration has no rule that sends .${extension} files through css-loader.`);
        }

        loaders.forEach((loader) => {
            loader.options = { ...loader.options, url: false };
        });
    });
};

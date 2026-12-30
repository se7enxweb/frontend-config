/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const fs = require('fs');

const getRealPath = (item) => (fs.existsSync(item) ? fs.realpathSync(item) : item);

/**
 * An entry is a path, a list of paths, or an object that has one of the two under "import".
 */
const readEntry = ({ entry }, entryName) => {
    if (!Object.hasOwn(entry, entryName)) {
        throw new Error(`The entry "${entryName}" does not exist.`);
    }

    const value = entry[entryName];

    return [value?.import ?? value].flat();
};

const writeEntry = ({ entry }, entryName, items) => {
    const value = entry[entryName];

    entry[entryName] = value?.import ? { ...value, import: items } : items;
};

/**
 * Puts new items at the end of an entry.
 */
const add = ({ ibexaConfig, entryName, newItems }) => {
    writeEntry(ibexaConfig, entryName, [...readEntry(ibexaConfig, entryName), ...newItems]);
};

/**
 * Puts a new item in the place of an existing one.
 */
const replace = ({ ibexaConfig, entryName, itemToReplace, newItem }) => {
    const items = readEntry(ibexaConfig, entryName);
    const searchedPath = fs.realpathSync(itemToReplace);
    const isReplaced = (item) => getRealPath(item) === searchedPath;

    if (!items.some(isReplaced)) {
        throw new Error(`The entry "${entryName}" does not contain the item "${itemToReplace}".`);
    }

    writeEntry(
        ibexaConfig,
        entryName,
        items.map((item) => (isReplaced(item) ? newItem : item)),
    );
};

/**
 * Takes items out of an entry. Items the entry does not contain are ignored.
 */
const remove = ({ ibexaConfig, entryName, itemsToRemove }) => {
    const items = readEntry(ibexaConfig, entryName);
    const removedPaths = itemsToRemove.map((item) => fs.realpathSync(item));

    writeEntry(
        ibexaConfig,
        entryName,
        items.filter((item) => !removedPaths.includes(getRealPath(item))),
    );
};

module.exports = { add, replace, remove };

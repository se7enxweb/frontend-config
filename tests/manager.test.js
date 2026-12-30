/*
 * Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.
 * GNU General Public License v2.0 (or any later version)
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { beforeEach, test } = require('node:test');
const { createProject, load } = require('./support/project');

const { add, replace, remove } = load('webpack-config/manager');

let root;
let ibexaConfig;
const file = (name) => path.join(root, name);

beforeEach(() => {
    root = createProject({ 'real/a.js': '', 'real/b.js': '', 'real/c.js': '', 'real/other.js': '' });
    fs.symlinkSync(file('real'), file('linked'));
    ibexaConfig = {
        entry: {
            main: [file('real/a.js'), file('real/b.js')],
            other: [file('real/other.js')],
            object: { import: [file('real/a.js')], dependOn: 'other' },
            single: file('real/a.js'),
        },
    };
});

test('add puts items at the end and leaves the other entries alone', () => {
    add({ ibexaConfig, entryName: 'main', newItems: [file('real/c.js'), 'some-module'] });

    assert.deepEqual(ibexaConfig.entry.main, [file('real/a.js'), file('real/b.js'), file('real/c.js'), 'some-module']);
    assert.deepEqual(ibexaConfig.entry.other, [file('real/other.js')]);
});

test('replace keeps the place of the item', () => {
    replace({ ibexaConfig, entryName: 'main', itemToReplace: file('real/a.js'), newItem: file('real/c.js') });

    assert.deepEqual(ibexaConfig.entry.main, [file('real/c.js'), file('real/b.js')]);
});

test('remove takes items out and ignores a file the entry does not contain', () => {
    remove({ ibexaConfig, entryName: 'main', itemsToRemove: [file('real/a.js'), file('real/c.js')] });

    assert.deepEqual(ibexaConfig.entry.main, [file('real/b.js')]);
});

test('linked files are found from both sides', () => {
    replace({ ibexaConfig, entryName: 'main', itemToReplace: file('linked/a.js'), newItem: file('linked/c.js') });
    assert.deepEqual(ibexaConfig.entry.main, [file('linked/c.js'), file('real/b.js')]);

    remove({ ibexaConfig, entryName: 'main', itemsToRemove: [file('real/c.js')] });
    assert.deepEqual(ibexaConfig.entry.main, [file('real/b.js')]);
});

test('entries in object form and single paths work', () => {
    add({ ibexaConfig, entryName: 'object', newItems: [file('real/b.js')] });
    replace({ ibexaConfig, entryName: 'object', itemToReplace: file('real/a.js'), newItem: file('real/c.js') });
    add({ ibexaConfig, entryName: 'single', newItems: [file('real/b.js')] });

    assert.deepEqual(ibexaConfig.entry.object, { import: [file('real/c.js'), file('real/b.js')], dependOn: 'other' });
    assert.deepEqual(ibexaConfig.entry.single, [file('real/a.js'), file('real/b.js')]);
});

test('errors name the entry and the item', () => {
    const item = file('real/a.js');

    [
        () => add({ ibexaConfig, entryName: 'missing', newItems: [] }),
        () => replace({ ibexaConfig, entryName: 'missing', itemToReplace: item, newItem: item }),
        () => remove({ ibexaConfig, entryName: 'missing', itemsToRemove: [] }),
    ].forEach((call) => assert.throws(call, /"missing"/));

    assert.throws(
        () => replace({ ibexaConfig, entryName: 'main', itemToReplace: file('real/c.js'), newItem: item }),
        (error) => error.message.includes('"main"') && error.message.includes(file('real/c.js')),
    );
    assert.throws(() => replace({ ibexaConfig, entryName: 'main', itemToReplace: file('none.js'), newItem: item }), { code: 'ENOENT' });
    assert.throws(() => remove({ ibexaConfig, entryName: 'main', itemsToRemove: [file('none.js')] }), { code: 'ENOENT' });
});

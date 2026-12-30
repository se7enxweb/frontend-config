# Frontend configuration for Exponential Platform

This is the branch for line 5 of the platform; line 6 uses the branch `6.x`.

This package builds the webpack configurations of the Exponential Platform administration interface with
[Webpack Encore](https://symfony.com/doc/current/frontend.html). The installed bundles name their scripts and style
sheets in files of their own; the platform collects these files in `var/encore/` when the Symfony cache is built, and
this package turns them into configurations.

## Requirements

- `@symfony/webpack-encore` 5.1 or later, or 6, and a version of Node that it supports
- in the project: `sass`, `sass-loader`, `typescript`, `ts-loader`, `@babel/core`, `@babel/preset-env` and
  `@babel/preset-react`
- a file `tsconfig.json` in the root folder of the project; its `paths` must name the folders of the aliases that
  TypeScript files import from, for example `@popperjs/core`
- a built Symfony cache (`php bin/console cache:clear`)

## Installation

Write this line into `devDependencies` of the `package.json` of the project, then run `yarn install` or `npm install`:

```json
"@ibexa/frontend-config": "https://github.com/se7enxweb/frontend-config#5.x"
```

In an older installation, change this one line in `package.json` and run the installation again; nothing else has to be
changed.

Always run Encore from the root folder of the project. All paths are relative to it.

## Building

    yarn encore production --config ./node_modules/@ibexa/frontend-config/ibexa.webpack.all.configs.js

| File | Builds |
|---|---|
| `ibexa.webpack.ibexa.configs.js` | the administration interface, into `public/assets/ibexa/build` |
| `ibexa.webpack.internals.configs.js` | configurations of the platform itself |
| `ibexa.webpack.libs.configs.js` | libraries |
| `ibexa.webpack.richtext.configs.js` | the rich text editor |
| `ibexa.webpack.all.configs.js` | all of them in one run |

The console command of the platform does the same:

    php bin/console ibexa:encore:compile --frontend-configs-name ibexa,internals,libs,richtext

## Use in a `webpack.config.js`

```js
const Encore = require('@symfony/webpack-encore');
const getConfigs = require('@ibexa/frontend-config/webpack-config/get-configs');
const getIbexaConfig = require('@ibexa/frontend-config/webpack-config/ibexa');

Encore.reset();

const ibexaConfig = getIbexaConfig((Encore) => {
    Encore.addAliases({ '@my-project': `${__dirname}/assets` });
});
const customConfigs = getConfigs(Encore, require('./var/encore/ibexa.webpack.custom.config.js'));

module.exports = [ibexaConfig, ...customConfigs];
```

- `getIbexaConfig(modify)` gives the configuration of the administration interface. The optional function gets Encore
  after all bundles have added their entries. **Encore is not reset before the build**, so you can prepare it; call
  `Encore.reset()` first if you have used it for something else. It is always reset afterwards.
- `getConfigs(Encore, paths)` loads a list of files and gives one flat array of configurations. Each file exports a
  configuration, an array of configurations, or a function that gets Encore and returns either. Encore is reset before
  each file.
- `webpack-config/internals`, `webpack-config/libs`, `webpack-config/richtext` and `webpack-config/all` export finished
  arrays.

## Changing entries of other bundles

A bundle can change the finished configuration in its `ibexa.config.manager.js`:

```js
const path = require('path');

module.exports = (ibexaConfig, manager) => {
    manager.add({
        ibexaConfig,
        entryName: 'ibexa-admin-ui-layout-js',
        newItems: [path.resolve(__dirname, '../public/js/additional.js')],
    });
};
```

| Function | Parameters | Effect |
|---|---|---|
| `add` | `ibexaConfig`, `entryName`, `newItems` | puts files at the end of the entry |
| `replace` | `ibexaConfig`, `entryName`, `itemToReplace`, `newItem` | puts a file in the place of another |
| `remove` | `ibexaConfig`, `entryName`, `itemsToRemove` | takes files out of the entry |

Files are compared by their real path, so linked packages work. The functions put a new list into the entry; read it from
`ibexaConfig.entry` again after a call. They are also available as `@ibexa/frontend-config/webpack-config/manager`.

## Files of a package

```js
const getBundleFilePath = require('@ibexa/frontend-config/helpers/get-ibexa-bundle-filepath');

getBundleFilePath('admin-ui/src/bundle/Resources/public/js/scripts/helpers/text.helper.js');
```

The function looks in `vendor/se7enxweb` first and in `vendor/ibexa` second, and respects `config.vendor-dir` of
`composer.json`.

## Limiting the minimizers

By default the JavaScript and CSS minimizers use all processors. Set `IBEXA_ENCORE_MINIMIZER_PARALLEL` on machines with
little memory:

| Value | Effect |
|---|---|
| not set or empty | all processors |
| `0` | no additional processes |
| `1`, `2`, ... | this number of processes |

## Tests

    npm ci
    npm test

The tests create small projects in the temporary folder of the system and build them with Encore.

## License

Copyright (C) 1998 - 2026 Exponential Foundation and 7x; All rights reserved.

GNU General Public License v2.0 (or any later version). See [LICENSE](LICENSE).

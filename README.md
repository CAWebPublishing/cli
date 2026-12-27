# @caweb/cli

CAWeb development commands for Webpack builds, Storybook, and WordPress.
Version 2 removes the previous audit, block, site, and synchronization commands.
Node 24.18 or newer is required.

## Usage

Install the CLI to use its commands. Storybook, Webpack, and WordPress
environment tooling are installed as CLI dependencies:

```bash
npm install --save-dev @caweb/cli
npx caweb build
npx caweb design
npx caweb design --port 6007 --host 127.0.0.1
```

For npm scripts:

```json
{
  "scripts": {
    "build": "caweb build",
    "design": "caweb design"
  }
}
```

`caweb --help` and `caweb --version` do not start Storybook. Arguments after
`design` are forwarded to `storybook dev`, except the obsolete `--no-open` flag.

## Webpack builds

`caweb build` uses the CLI's installed `@caweb/webpack` configuration and
Webpack tooling. By default it emits development and production assets in
`build/`; use `--mode development` or `--mode production` for one build.
Other Webpack CLI options are forwarded.

The CLI automatically loads `webpack.config.cjs` or `webpack.config.js` from
the project root, preferring `.cjs` if both exist. An explicit `--config` or
`-c` selects a configuration instead. Export an object or a function returning
one, containing only project overrides:

```js
export default {
  entry: { app: './src/app.js' },
};
```

Overrides are merged into each build. A custom `entry` replaces the shared
default rather than adding to it. Configuration functions receive Webpack's
`env` and `argv`; an array of two overrides maps to development and production.
Avoid importing and merging the shared config yourself, as the CLI does that.

## Storybook configuration

Create `storybook.config.js` at the project root:

```js
export default {
  main: {
    stories: ['./src/**/*.stories.@(js|jsx|ts|tsx)'],
    staticDirs: ['./public'],
  },
  caweb: {
    builders: { scss: false },
  },
};
```

Main settings default to the React/Vite framework. The shared CAWeb preset is
registered automatically; configure it through `caweb`, not `main.addons`.
Paths are relative to the root config file.

Set `preview: './storybook.preview.jsx'` when browser-only decorators, styles, or
runtime scripts are needed. Keep those imports in that module, not the
Node-evaluated root config. Main configuration is evaluated by the Storybook
child after environment loading, so its hooks and environment access remain
intact.

CLI generates temporary main/middleware adapters under the stable
`.caweb-storybook/` directory, using isolated subdirectories for concurrent
runs. It removes each run on normal completion, startup errors, or handled
SIGINT/SIGTERM, and prunes stale runs on the next start. Storybook's generated
lock contents are preserved in root `storybook.lock`. No maintained `.storybook`
folder is required. Ignore `.caweb-storybook/` for leftovers after a forced kill
or system crash.

An explicit `-c`/`--config-dir` bypasses the root bridge. Without a root config,
the existing native Storybook configuration behavior is unchanged.

## Startup behavior

- Uses the consumer's working directory for configuration and `.env` files.
- Loads `.env` followed by `.env.local`, preserving shell environment values.
- Explicit port/host flags take precedence over `SB_DEV_PORT`/`SB_DEV_HOST`.
- Defaults to port `6006`; host binding is optional.
- Forces `CI=true` and `BROWSER=none` to prevent duplicate browser tabs.
- Resolves the project's Storybook executable when present, otherwise uses the
  CLI's dependency, and invokes it directly with Node.
- Preserves child exit codes/signals and reports startup failures.

The CLI installs `@caweb/storybook` and its React/Vite Storybook stack. Configure
the shared preset and the React/Vite framework in the project. The shared package
owns CAWeb builders, middleware, preview helpers, and schemas; this CLI does not
duplicate or re-export them, or require the design system.

Projects with their own Storybook installation must use compatible 11.1.x
Storybook and React/Vite framework versions; upgrade existing 11.0.x installs.

The CLI's Webpack build tooling is separate from Storybook's Vite framework.
The CLI provides `caweb build` through `@caweb/webpack`; Storybook uses the
shared `@caweb/storybook` preset with `@storybook/react-vite`. The design system
uses CLI commands. Projects still declare tools they directly import or
execute, rather than depending on npm hoisting.

## Library API

```js
import { startStorybook } from '@caweb/cli';

const { code, signal } = await startStorybook(['--quiet'], {
  cwd: '/path/to/project',
});
```

The API returns child completion status without exiting the caller or mutating
its environment. Storybook-specific implementation lives in `lib/storybook/`;
the public `@caweb/cli` import remains unchanged.

## WordPress environment

Docker must be installed and running. Start the CAWeb environment with:

```bash
npx caweb env start
npx caweb env shell
npx caweb env stop
```

`caweb env` wraps `@wordpress/env` commands. Native commands and their options
are forwarded; `clean` aliases `reset`, and `shell tests` opens the test
container when enabled in the override configuration. `start` requires the Docker
runtime and also accepts `--plugin`, `--theme`, `--multisite`, and `--subdomain`
(with `--multisite`). It does not accept a custom `--config` path.

Each start overwrites the project's `.wp-env.json` with the CAWeb configuration.
It preserves `.wp-env.override.json`, prompting for missing Elegant Themes
credentials or using `ET_USERNAME` and `ET_API_KEY` from the environment. The
credentials are stored in that override file; keep it out of version control.
After a successful start, the CLI activates CAWeb, removes default WordPress
themes, installs Divi and Divi Builder when missing, and applies CAWeb/Divi
settings. `--no-scripts` skips this post-start setup. Site synchronization is
not included.

The CLI package's `package.json` contains the WordPress, PHP, CAWeb, and Query
Monitor versions and WordPress defaults used to generate the configuration.
`DIVI_VER` is retained as metadata; the Elegant Themes download API selects
the Divi version. Use `.wp-env.override.json` for project-specific settings.

## Development

```bash
npm install
npm test
npm pack
```

Tests use fixture executables; they do not start a real Storybook server.

Development uses the published Storybook and Webpack packages.

GitHub Actions installs dependencies and tests pull requests, pushes to `main`,
and manually dispatched runs. After tests pass on a push to `main`, it publishes
to npm, creates a GitHub release, and creates a branch named for the package
version at the published commit. An existing version branch is left unchanged.
Prerelease versions use the npm `beta` tag; other versions use `latest`.
Configure an npm trusted publisher for
`CAWebPublishing/cli` with the workflow filename `publish.yml` and allow
direct `npm publish`. Each published version must be new; npm does not permit
republishing the same version.

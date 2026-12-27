# Changelog

Notable changes follow [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [2.1.1] - 2026-12-27

### Changed
- Require the Storybook 11.1.x stack instead of the previously supported 11.0.x stack.
- Install the Storybook React/Vite stack as CLI dependencies, with fallback resolution for nested installs.
- Use a stable `.caweb-storybook/` adapter directory with isolated subdirectories for concurrent runs.
- Update Inquirer, Webpack CLI, Webpack, and the shared Webpack package to their latest compatible releases.
- Add JSDoc to CLI functions and test helpers, with comments for non-obvious behavior.
- Clarify CLI versus Storybook consumer dependencies in the installation guide.

## [2.1.0] - 2026-12-26

### Added
- Restore `caweb build` with shared Webpack defaults and per-build project configuration overrides.
- Restore the CLI package configuration for WordPress versions and defaults.
- Restore CAWeb and Divi WordPress environment management under `caweb env`, excluding site synchronization.
- Add shared repository instructions and test-gated npm publishing with GitHub releases.
- Discover root `storybook.config.js`, generate shared Storybook adapters, and clean them up on completion, startup failure, or interruption while preserving native `--config-dir` usage.
- Minimal `caweb design` command and reusable `startStorybook` library API.
- Consumer-local environment loading, port/host overrides, and direct Node execution.
- Startup failure reporting, child exit-status propagation, and focused launcher tests.

### Changed
- Align Storybook peers and development dependencies with the Vite-based
  `@caweb/storybook` 1.1.0 integration and use `@caweb/webpack` 3.2.
- Create a version-named branch after publishing, without changing an existing branch.
- Ignore local wp-env configuration files in the CLI repository.
- Restore the historical 1.x release notes in Keep a Changelog format.
- Require Node 24.18 or newer for the WordPress environment dependencies.
- Name the npm publishing workflow `publish.yml` consistently with shared tooling.
- Use published Storybook and Webpack packages for development, update the Storybook peer range, and align Node support with the shared tooling.
- Normalize the CLI executable path for npm publishing.
- Organize the Storybook launcher under `lib/storybook/start.js` while preserving the public CLI and library API.
- Require shared `@caweb/storybook` and upstream Storybook peers, establishing the Webpack -> Storybook -> CLI -> design-system layering without re-exporting tooling APIs.
- Publish the reorganized CLI as version 2.

### Fixed
- Resolve the shared Webpack package from npm instead of a local tarball in the lockfile.

### Removed
- Previous Webpack serve, audit, block, site, sync, and script-generation commands.

## [2.0.0] - 2026-12-23

### Added
- Baseline metadata for the Storybook-only CLI package.

## [1.18.11] - 2026-12-16

### Changed
- Updated npm packages

## [1.18.10] - 2026-12-16

### Changed
- Updated npm packages

### Fixed
- Fixed issue with cross-spawn sync reference

## [1.18.9] - 2026-12-16

### Changed
- Updated npm packages

## [1.18.8] - 2026-12-16

### Fixed
- Fixed issue with cross-spawn import statement

## [1.18.7] - 2026-12-16

### Added
- Added new restore instructions

### Changed
- Updated WordPress core to 7.2.0
- Updated npm packages

## [1.18.6] - 2026-11-18

### Changed
- Updated npm packages
- Updated WordPress core to 7.1.5

### Removed
- removed crypto dependency, using built in node:crypto instead
- removed axios-retry since it was no longer maintained, using retry-axios

## [1.18.5] - 2026-11-04

### Changed
- Updated npm packages

## [1.18.4] - 2026-11-04

### Changed
- Updated npm packages
- Updated WordPress core to 7.1.4

## [1.18.3] - 2026-10-08

### Changed
- Updated npm packages
- Updated WordPress core to 7.1.3

## [1.18.2] - 2026-09-22

### Changed
- Updated npm packages
- Updated WordPress core to 7.1.2

## [1.18.1] - 2026-09-21

### Changed
- Updated npm packages
- Updated WordPress core to 7.1.1

## [1.18.0] - 2026-09-03

### Changed
- Updated npm packages
- Updated WordPress core to 7.1

## [1.17.6] - 2026-08-15

### Changed
- Updated npm packages

## [1.17.5] - 2026-08-15

### Changed
- Updated npm packages

## [1.17.4] - 2026-08-14

### Changed
- Updated WordPress core to 7.0.4
- Updated npm packages

## [1.17.3] - 2026-07-20

### Changed
- Updated WordPress core to 7.0.2
- Updated npm packages

## [1.17.2] - 2026-06-15

### Changed
- Updated npm packages

## [1.17.1] - 2026-06-15

### Changed
- Updated npm packages

## [1.17.0] - 2026-06-12

### Changed
- Updated npm packages
- Updated WordPress core to 7.0

## [1.16.17] - 2026-06-09

### Changed
- Updated npm packages

## [1.16.16] - 2026-05-08

### Changed
- Updated npm packages

## [1.16.15] - 2026-05-07

### Changed
- Updated npm packages
- Updated start command, wp-env changed its working directory path naming convention

## [1.16.14] - 2026-04-04

### Changed
- Updated npm packages

## [1.16.13] - 2026-04-03

### Changed
- Updated commands to match wp-env
  - installPath was removed
  - reset is missing
  - cleanup is missing
  - status is missing
- Updated Query Monitor version
- Updated CAWeb version

## [1.16.12] - 2026-03-17

### Changed
- Updated WordPress version
- Updated wp-env config that is autogenerated to match new wp-env configurations
- Updated npm packages

## [1.16.11] - 2026-03-06

### Changed
- Updated npm packages

## [1.16.10] - 2026-03-06

### Changed
- Updated npm packages

## [1.16.9] - 2026-03-04

### Changed
- Updated npm packages

## [1.16.8] - 2026-03-04

### Changed
- Updated npm packages

## [1.16.7] - 2026-03-04

### Changed
- Updated npm packages

## [1.16.6] - 2026-03-03

### Changed
- Updated npm packages

## [1.16.5] - 2026-03-03

### Changed
- Updated npm packages

## [1.16.4] - 2026-03-02

### Changed
- Updated npm packages

## [1.16.3] - 2026-03-02

### Added
- Added 3/5 and 2/5 Columns to site conversion process

### Changed
- Updated npm packages

## [1.16.2] - 2026-02-27

### Changed
- Updated npm packages

## [1.16.1] - 2026-02-26

### Changed
- Updated npm packages

## [1.16.0] - 2026-02-19

### Changed
- Updated WordPress, Divi and Query Monitor versions
- Unknown flags passed to the runCMD are now appended to the CAWEB_NODE_OPTIONS, on Mac unknown flags cant be passed to NODE_OPTIONS
- webpack build/serve pass unknownArgs to runCMD
- Updated npm packages, had to add @nobles/hashes due to conflict with jsdom not satisfying @exodus/bytes version

### Fixed
- Fixed issue with webpack plugins additional pages not loading on Mac due to file naming path

## [1.15.21] - 2026-02-12

### Changed
- Updated npm packages

## [1.15.20] - 2026-02-12

### Changed
- Updated npm packages

## [1.15.19] - 2026-02-12

### Changed
- Updated npm packages

## [1.15.18] - 2026-02-12

### Added
- Added sitemap to site generation
- Added new --no-sitemap to serve command

### Changed
- Updated npm packages
- Updated docs

## [1.15.17] - 2026-02-11

### Added
- Added image shortcode to site conversion

### Changed
- Updated webpack plugins declaration
- Updated gen-scripts
- Updated npm packages

## [1.15.16] - 2026-02-10

### Changed
- Updated npm packages

## [1.15.15] - 2026-02-10

### Changed
- Updated npm packages

## [1.15.14] - 2026-02-10

### Changed
- Updated npm packages

## [1.15.13] - 2026-02-10

### Changed
- Updated npm packages

## [1.15.12] - 2026-01-29

### Changed
- Updated npm packages
- Updated webpack serve command, now passes external plugins config
- Updated references in the wordpress afterExecute script

## [1.15.11] - 2026-01-17

### Changed
- Updated workflow, removed inputs they dont work
- Updated npm packages

## [1.15.10] - 2026-01-15

### Changed
- Updated workflow should now create a new version branch whenever a package is published

## [1.15.9] - 2026-01-13

### Changed
- Updated npm packages

## [1.15.8] - 2026-01-09

### Changed
- build/serve flag script no longer filters out duplicates

## [1.15.7] - 2026-01-09

### Changed
- Updated npm packages

## [1.15.6] - 2026-01-09

### Changed
- Updated npm packages

## [1.15.5] - 2026-01-09

### Added
- Added script to generate build/serve flags for webpack commands

### Changed
- --merge flag is only added if more than one config file is specified
- --template flag for serve command now uses argParser to allow for passing local file as well
- Updated npm packages

## [1.15.4] - 2026-01-07

### Changed
- webpack build/serve command updated filters out unknown flags and passes as argv0

## [1.15.3] - 2026-01-07

### Changed
- webpack build/serve command updated too allow all flags to be passed to command

## [1.15.2] - 2026-01-07

### Changed
- Updated npm packages
- Updated npm workflow

### Removed
- Removed css-audit submodule

## [1.15.1] - 2025-12-04

### Changed
- Updated WordPress core to 6.9

## [1.15.0] - 2025-12-04

### Changed
- Updated PHP version to 8.4
- Updated WordPress core to 6.9.0
- Updated npm packages

## [1.14.11] - 2025-11-08

### Changed
- Updated npm packages

## [1.14.10] - 2025-11-07

### Changed
- Updated npm packages

## [1.14.9] - 2025-11-01

### Fixed
- Fixed issue with external flag

## [1.14.8] - 2025-11-01

### Added
- Added no-external flag to the build command

### Changed
- Updated sync process and removed debug messages and fixed issues with flags not overwriting correctly

## [1.14.7] - 2025-10-30

### Fixed
- Fixed issue with shell command not working properly

## [1.14.6] - 2025-10-29

### Changed
- Updated npm packages

## [1.14.5] - 2025-10-29

### Changed
- Updated npm packages

## [1.14.4] - 2025-10-28

### Changed
- Further cleaned up afterStart script

### Fixed
- Fixed issue with CAWeb Options not being set properly

## [1.14.3] - 2025-10-28

### Changed
- bare flag removed, Divi is now installed if its not already installed.

## [1.14.2] - 2025-10-28

### Changed
- .wp-env.json is now always generated.

## [1.14.1] - 2025-10-28

### Changed
- Updated npm packages

### Fixed
- Fixed issue with System Options not being found

## [1.14.0] - 2025-10-27

### Added
- Added the @wordpress/env@10.33.0 md5 utility helpers since they were no longer being exported

### Changed
- Simplified startup by creating new afterStart Lifecycle Script

### Removed
- Removed download-sources file, resources are download via the .wp-env.json file now
- Removed update-plugins command

## [1.13.7] - 2025-10-23

### Changed
- Updated npm packages

## [1.13.6] - 2025-07-31

### Fixed
- Fixed issue with CAWeb FavIcon and Org Logo not linking appropriately due to port being in wrong location

## [1.13.5] - 2025-07-29

### Changed
- Updated npm packages

## [1.13.4] - 2025-07-23

### Changed
- Updated npm packages

## [1.13.3] - 2025-07-23

### Changed
- Updated spinner error handling, some Docker compose errors weren't displaying properly

## [1.13.2] - 2025-07-18

### Changed
- Updated npm packages

### Removed
- Removed WP_ENV_PHPMYADMIN_PORT and WP_ENV_TESTS_PHPMYADMIN_PORT config variables

## [1.13.1] - 2025-07-18

### Removed
- Removed webpack npm plugins

## [1.13.0] - 2025-07-18

### Changed
- Updated WP Core to 6.8.2
- Updated npm packages

## [1.12.4] - 2025-07-07

### Added
- Added output-folder flag to audit command

### Changed
- Updated npm packages

## [1.12.3] - 2025-07-07

### Changed
- Updated spinner error handling so that thrown errors display the message without the stack trace

## [1.12.2] - 2025-06-27

### Added
- Initialized sync property if none exists

### Removed
- Removed bare flag from launch:sync script

## [1.12.1] - 2025-06-17

### Changed
- Updated Get Started directions
- create-site command will now create content/pages directory if it doesn't exist

### Fixed
- Fixed issue with exported name not found

## [1.12.0] - 2025-06-17

### Added
- Added new gen-scripts command which will added various scripts to the project
- Added GetStarted documentation
- Added default sources to download-sources
- Added CAWEB_FAV_ICON environment variable to options.js which will update the CAWeb Options fav icon
- Added CAWEB_ORG_LOGO environment variable to options.js which will update the CAWeb Options organization logo
- Added default .htaccess for single site instances

### Changed
- Updated start command, removed our phpMyAdmin container since wp-env now provides it
- Update convert-site, create-site, and sync processes
- docker compose override file no longer gets generated
- cli config.yml no longer gets generated
- Application Password now gets generated whenever instance is updated
- Stop and Destroy command no longer needs to be overwritten
- shell and update-plugins commands moved to env directory

## [1.11.2] - 2025-06-10

### Added
- Added some validation during convert-site process

### Changed
- Updated commands readme.md
- createTaxonomies function now returns the collection
- Sync command now allows for syncing from static to local
- CAWeb Card Module added to the generateModuleShortcodes function more to come

## [1.11.1] - 2025-05-27

### Added
- Added new create-site command which generates a caweb.json file bases on a series of questions
- Added new convert-site command will attempt to convert a site into shortcodes

### Fixed
- Fixed issue with build/serve command requesting wrong webpack.config.js file

## [1.11.0] - 2025-05-08

### Changed
- Updated WP Core to 6.8.1

## [1.10.12] - 2025-05-08

### Changed
- Updated npm packages

## [1.10.11] - 2025-05-08

### Changed
- Updated npm packages

## [1.10.10] - 2025-05-05

### Changed
- Updated npm packages

## [1.10.9] - 2025-05-05

### Changed
- Updated npm packages

## [1.10.8] - 2025-05-02

### Changed
- Updated npm packages

## [1.10.7] - 2025-05-01

### Changed
- Updated npm packages

## [1.10.6] - 2025-05-01

### Added
- Added missing rimraf dependency

## [1.10.5] - 2025-05-01

### Changed
- Updated npm packages

## [1.10.4] - 2025-05-01

### Changed
- Updated npm packages

## [1.10.3] - 2025-04-22

### Changed
- Updated npm packages

## [1.10.2] - 2025-04-21

### Changed
- Updated npm packages

## [1.10.1] - 2025-04-17

### Fixed
- Corrected WordPress core version

## [1.10.0] - 2025-04-16

### Changed
- Update WordPress core

## [1.9.11] - 2025-04-15

### Changed
- Updated npm packages

## [1.9.10] - 2025-04-03

### Changed
- Updated npm packages

## [1.9.9] - 2025-04-03

### Changed
- Updated npm packages

## [1.9.8] - 2025-03-25

### Changed
- Updated npm packages

## [1.9.7] - 2025-03-10

### Changed
- Updated npm packages

## [1.9.6] - 2025-03-07

### Changed
- Updated npm packages

## [1.9.5] - 2025-02-28

### Changed
- Updated npm packages

## [1.9.4] - 2025-02-27

### Changed
- Updated npm packages

## [1.9.3] - 2025-02-24

### Changed
- Updated npm packages

## [1.9.2] - 2025-02-21

### Changed
- Updated npm packages

## [1.9.1] - 2025-02-20

### Changed
- Updated npm packages

## [1.9.0] - 2025-02-19

### Changed
- Update WordPress core
- Updated npm packages

## [1.8.14] - 2025-01-23

### Changed
- Updated npm packages

## [1.8.13] - 2025-01-21

### Changed
- Updated npm packages

## [1.8.12] - 2025-01-15

### Changed
- Updated npm packages

## [1.8.11] - 2025-01-14

### Changed
- Updated npm packages

## [1.8.10] - 2025-01-14

### Added
- Added .allowExcessArguments(true) to all commands

### Changed
- Updated npm packages

## [1.8.9] - 2025-01-14

### Changed
- Updated npm packages

## [1.8.8] - 2025-01-13

### Changed
- Updated npm packages

## [1.8.7] - 2024-12-17

### Changed
- Updated npm packages

### Fixed
- Fixed issue with rimraf default export

## [1.8.6] - 2024-12-10

### Changed
- Updated npm packages

## [1.8.5] - 2024-12-06

### Changed
- Updated npm packages

## [1.8.4] - 2024-12-04

### Changed
- Updated npm packages

## [1.8.3] - 2024-11-22

### Changed
- Updated npm packages

## [1.8.2] - 2024-11-21

### Changed
- Updated WordPress core to 6.7.1

## [1.8.1] - 2024-11-21

### Fixed
- Fixed issue with WordPress core reference

## [1.8.0] - 2024-11-21

### Changed
- Updated WordPress core to 6.7
- updated npm packages
- Updated create block template npm dependencies version

## [1.7.6] - 2024-11-15

### Changed
- Updated npm packages

## [1.7.5] - 2024-11-06

### Changed
- Updated npm packages

## [1.7.4] - 2024-11-05

### Changed
- Updated npm packages

## [1.7.3] - 2024-11-05

### Changed
- Updated npm packages

## [1.7.2] - 2024-11-05

### Changed
- Updated npm packages

## [1.7.1] - 2024-11-04

### Changed
- Updated npm packages

## [1.7.0] - 2024-11-01

### Added
- Added missing npm packages

### Changed
- Updated create-block template dependencies
- Updated npm packages
- Updated webpack build/serve commands

## [1.6.29] - 2024-10-28

### Changed
- Updated npm packages

## [1.6.28] - 2024-10-28

### Changed
- Updated npm packages

## [1.6.27] - 2024-10-28

### Changed
- Updated npm packages

## [1.6.26] - 2024-10-17

### Removed
- Removed auto download of Design System Plugin

## [1.6.25] - 2024-10-08

### Changed
- Updated npm packages

## [1.6.24] - 2024-10-08

### Fixed
- Fixed issues with docker-compose declarations

## [1.6.23] - 2024-10-08

### Changed
- Updated npm packages

## [1.6.22] - 2024-09-27

### Changed
- Updated npm packages

## [1.6.21] - 2024-09-27

### Changed
- Updated npm packages

## [1.6.20] - 2024-09-27

### Changed
- Updated npm packages

## [1.6.19] - 2024-09-19

### Added
- Added false option to webpack serve

### Changed
- webpack commands no longer using NODE_OPTIONS
- Updated npm packages

## [1.6.18] - 2024-09-17

### Changed
- Updated npm packages

## [1.6.17] - 2024-09-13

### Changed
- Updated npm packages

## [1.6.16] - 2024-09-13

### Changed
- Updated npm packages

## [1.6.15] - 2024-09-12

### Changed
- Updated WordPress core to 6.6.2

## [1.6.14] - 2024-09-11

### Changed
- Updated npm packages

### Fixed
- Fixed issue with webpack config in common js format

## [1.6.13] - 2024-09-10

### Changed
- Updated npm packages

## [1.6.12] - 2024-09-10

### Changed
- Updated npm packages
- Updated create-block npm dependencies

## [1.6.11] - 2024-09-05

### Removed
- Removed debugging messages from sync process

## [1.6.10] - 2024-08-27

### Changed
- Updated npm packages

## [1.6.9] - 2024-08-16

### Changed
- Updated npm packages

## [1.6.8] - 2024-08-16

### Changed
- Updated npm packages

## [1.6.7] - 2024-08-15

### Added
- Added missing dependencies

## [1.6.6] - 2024-08-14

### Changed
- Updated php version for WP instances

## [1.6.5] - 2024-08-14

### Changed
- Updated npm packages

## [1.6.4] - 2024-07-31

### Changed
- Updated npm packages

## [1.6.3] - 2024-07-31

### Changed
- Updated npm packages

## [1.6.2] - 2024-07-30

### Changed
- Updated npm packages

## [1.6.1] - 2024-07-30

### Changed
- Updated block template npm dependencies
- Updated npm packages

## [1.6.0] - 2024-07-30

### Changed
- Updated npm packages

### Removed
- Removed version from docker-compose.override.yml the field is obsolete

## [1.5.11] - 2024-07-29

### Added
- Added additional flags to serve command

### Changed
- Update npm packages

## [1.5.10] - 2024-07-25

### Changed
- Update npm packages

## [1.5.9] - 2024-07-25

### Added
- Added template flag to serve command

## [1.5.8] - 2024-07-25

### Added
- Added debug to sync process

### Changed
- Update npm packages

## [1.5.7] - 2024-07-24

### Changed
- Updated WordPress to 6.6.1

## [1.5.6] - 2024-07-23

### Added
- Added CAWebPublishing Development plugin to download source

### Changed
- Update npm packages

## [1.5.5] - 2024-07-23

### Added
- Added sync to default config
- Added descriptions to sync options
- Added additional messaging to interactive process

### Changed
- Updated WordPress to 6.6

## [1.5.4] - 2024-07-22

### Changed
- Update npm packages

## [1.5.3] - 2024-07-18

### Changed
- Update npm packages

## [1.5.2] - 2024-07-18

### Added
- Added interactive mode for sync command

### Changed
- Update npm packages
- create-block command now uses @inquirer/prompts instead of inquirer

## [1.5.1] - 2024-07-17

### Added
- Added Alias to Webpack build/start commands

### Changed
- Update npm packages

## [1.5.0] - 2024-07-15

### Changed
- All lib/webpack plugins have been moved to their respective packages
- Now using the @caweb/webpack package suite

## [1.4.6]

### Fixed
- Fixed issue with jshint reporter

## [1.4.5] - 2024-07-10

### Added
- Added missing npm package

## [1.4.4] - 2024-07-09

### Added
- Added new commands reference sheet

### Changed
- jshint and cli jshint command now use new @caweb/jshint-webpack-plugin class
- accessibility-checker and cli a11y command now use new @caweb/a11y-webpack-plugin class
- css-audit and cli audit command now use new @caweb/css-audit-webpack-plugin class

### Fixed
- Fixed issue with webpack file naming

## [1.4.3] - 2024-07-02

### Added
- Added new audit command which runs WordPress CSS Audit tool
- Added --audit flag to serve command
- Added css-audit directory to webpack config static directories

### Changed
- Submoduled WordPress/css-audit repo
- Cleaned up build/serve commands
- Update Core WordPress version to 6.5.5

## [1.4.2] - 2024-06-24

### Added
- Added hot flag to webpack serve command

## [1.4.1] - 2024-06-19

### Fixed
- Fixed self documentor script
- Fixed a11y checker

## [1.4.0] - 2024-06-12

### Changed
- Update Core WordPress version to 6.5.4
- Update all npm package reference
- Updated serve command, site generator and webpack config process

## [1.3.17] - 2024-05-15

### Changed
- Updated Core WordPress version to 6.5.3
- Updated npm package reference

## [1.3.16] - 2024-04-09

### Changed
- Update @wordpress/icons version for block template

### Fixed
- Fixed issue with render and viewScript in block template

### Removed
- Removed change-case dependency

## [1.3.15] - 2024-04-09

### Fixed
- Removed issue from .svg webpack rules

### Removed
- Removed data-viz categories from block template
- Removed allowed_block_types filter

## [1.3.14] - 2024-04-04

### Changed
- Webpack config updated to output.clean = true
- Updated create-block template

## [1.3.13] - 2024-04-03

### Added
- Added error handler to webpack build command
- Added @wordpress/create-block to npm packages list
- Added @wordpress/scripts to npm packages list

### Changed
- Updated @wordpress/icons for create-block template
- Updated create-block run command parameters
- Updated update-block, process no longer destructively overwrites package.json or plugin.php header file

## [1.3.12] - 2024-04-02

### Added
- Added sanity check for media library

### Removed
- Removed include param for menu items.

## [1.3.11] - 2024-03-26

### Changed
- Commented out browserlist from webpack config

## [1.3.10] - 2024-03-26

### Added
- Added extension to bin file for extensionless support

## [1.3.8] - 2024-03-26

### Added
- Added debug message to media library collection

### Changed
- Max execution time set to 300 seconds

### Fixed
- Fixed issue when media is uploaded sometimes warnings will be included with the data. ( This occurs mostly if WP_DEBUG is true )

## [1.3.7] - 2024-03-22

### Added
- Added title and description to settings when syncing

### Changed
- Updated permalink structure to /%year%/%monthnum%/%postname%/

## [1.3.6] - 2024-03-21

### Added
- Added filter when grabbing parentItems to remove any undefined objects

## [1.3.5] - 2024-03-07

### Fixed
- Resolved issue when include argument not passed during full sync

## [1.3.4] - 2024-03-07

### Added
- Added orderby argument to GET requests

### Changed
- Refined sync process
- Any Media items src'd in page/post content are now sync'd
- Any parent page/posts are now sync'd

### Removed
- Removed ssh generation in cli config.yml

## [1.3.3] - 2024-03-03

### Changed
- Updated sync endpoint reference
- Sync uses CAWebPublishing Development Plugin to maintain ID's

### Fixed
- Fixed issue with webpack publicPath not referencing correct path location

### Removed
- Removed timeout from requests
- Removed ssh, posts_per_page param from being added to every request
- Removed wp-cli.phar

## [1.3.2] - 2024-02-28

### Changed
- Updated package dependencies
- Axios Error Handling now done by spinner

### Fixed
- Fixed issues with stderr mode being invalid
- Fixed issue with sync of menus

## [1.3.0] - 2024-02-15

### Added
- Added more options to start command
- Added build, serve, a11y, sync commands
- Added wp-cli.phar build
- Added template for create-block command

## [1.2.0] - 2024-01-03

### Added
- Added create-block command
- Added update-block command
- Added plugin/theme options to start command

## [1.1.0] - 2024-01-02

### Changed
- Converted to ESM
- Upgraded Docker Compose from v1 to V2

## [1.0.5] - 2023-12-15

### Added
- Added config.yml to cli containers

## [1.0.4] - 2023-12-14

### Changed
- Simplified codebase

## [1.0.3] - 2023-12-11

### Added
- Added Query Monitor plugin to plugin sources

## [1.0.2] - 2023-11-27

### Added
- Added new update-command
- Added Design System plugin to plugin sources

### Changed
- CAWeb and Divi options are now configurable
- Permalink is configurable

## [1.0.1] - 2023-11-21

### Added
- Launches WordPress environments locally with wp-env
- Added phpMyAdmin services to Docker
- Added default WP configurations

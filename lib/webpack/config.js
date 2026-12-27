import { pathToFileURL } from 'node:url';
import createConfig from '@caweb/webpack';
import { merge } from 'webpack-merge';

/**
 * Apply consumer Webpack configurations to the shared development and production builds.
 * @param {object} env Webpack environment options.
 * @param {object} argv Webpack CLI arguments.
 * @returns {Promise<object|object[]>} The merged configuration or configuration list.
 */
export default async (env, argv) => {
  const shared = createConfig(env, argv);
  const builds = Array.isArray(shared) ? shared : [shared];
  const files = JSON.parse(process.env.CAWEB_WEBPACK_CONFIGS);
  let productionDependenciesOverridden = false;

  for (const file of files) {
    const exported = (await import(pathToFileURL(file).href)).default;
    const config = typeof exported === 'function' ? await exported(env, argv) : await exported;
    const overlays = Array.isArray(config) ? config : [config];
    if (!overlays.length || overlays.some((item) => !item || typeof item !== 'object' || Array.isArray(item))) {
      throw new Error(`Webpack configuration ${file} must export an object or an array of objects.`);
    }
    if (overlays.length > 1 && overlays.length !== 2) {
      throw new Error(`Webpack configuration ${file} must provide one override or development and production overrides.`);
    }
    for (let index = 0; index < builds.length; index += 1) {
      const build = builds[index];
      // A two-entry array can name configs explicitly; otherwise its order is dev then production.
      const overlay = overlays.length === 1 ? overlays[0] :
        overlays.find((item) => item.name === build.name || item.mode === build.mode) ??
        overlays[build.mode === 'production' ? 1 : 0];
      if (build.mode === 'production' && Object.hasOwn(overlay, 'dependencies')) {
        productionDependenciesOverridden = true;
      }
      const merged = merge(build, overlay);
      // An explicit entry replaces the shared entry instead of being merged into it.
      if (Object.hasOwn(overlay, 'entry')) merged.entry = overlay.entry;
      builds[index] = merged;
    }
  }

  if (builds.length > 1) {
    if (builds[0].name === builds[1].name) {
      throw new Error('Development and production Webpack configurations must have different names.');
    }
    builds[1].dependencies = builds[1].dependencies?.map((name) =>
      name === 'development' ? builds[0].name : name);
    // The shared dependency only coordinates cleaning when both builds run, unless the consumer supplied its own.
    if (!productionDependenciesOverridden && argv.configName?.includes(builds[1].name) &&
        !argv.configName.includes(builds[0].name)) {
      delete builds[1].dependencies;
    }
  }
  return Array.isArray(shared) ? builds : builds[0];
};

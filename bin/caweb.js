#!/usr/bin/env node
import fs from 'node:fs';
import { startStorybook } from '../lib/storybook/start.js';

const [command, ...args] = process.argv.slice(2);
const help = 'Usage: caweb build [Webpack build options]\n' +
  '       caweb design [Storybook dev options]\n' +
  '       caweb env <wp-env command> [options]\n\n' +
  'Builds the project, starts Storybook, or manages a CAWeb WordPress environment.';

try {
  if (!command || command === '--help' || command === '-h') {
    console.log(help);
  } else if (command === '--version' || command === '-v') {
    console.log(JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version);
  } else if (command === 'build') {
    const { build } = await import('../lib/webpack/build.js');
    const { code, signal } = await build(args);
    if (signal) {
      // Re-raise the child signal so callers observe signal termination, not a normal exit code.
      process.kill(process.pid, signal);
    } else {
      process.exitCode = code ?? 1;
    }
  } else if (command === 'design') {
    const { code, signal } = await startStorybook(args);
    if (signal) {
      // Re-raise the child signal so callers observe signal termination, not a normal exit code.
      process.kill(process.pid, signal);
    } else {
      process.exitCode = code ?? 1;
    }
  } else if (command === 'env') {
    if (args.includes('--help') || args.length === 0) {
      console.log('CAWeb start options: --plugin, --theme, --multisite, --subdomain');
      console.log('CAWeb shell: caweb env shell [development|tests]\n');
    }
    const { runWordPressEnvironment } = await import('../lib/wordpress/env.js');
    const { code, signal } = await runWordPressEnvironment(args);
    if (signal) {
      // Re-raise the child signal so callers observe signal termination, not a normal exit code.
      process.kill(process.pid, signal);
    } else {
      process.exitCode = code ?? 1;
    }
  } else {
    throw new Error(`Unknown command: ${command}\n\n${help}`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}

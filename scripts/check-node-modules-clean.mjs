#!/usr/bin/env node
/**
 * Guard: no package folder below `node_modules` holds a `.git` entry.
 *
 * Why: a `file:` dependency on a sibling folder makes the installer copy the
 * whole folder, `.git` included. The installer hard-links the files, so a
 * write through one path shows in the sibling repository, and a tool that
 * lists the git worktrees of the sibling refuses to work. A `link:`
 * dependency installs a link and copies nothing, so this guard passes it: the
 * guard does not follow a link.
 *
 * The guard reads each package folder of `node_modules`, the packages of a
 * scope folder (`@scope/name`), and the packages in a `node_modules` folder
 * that a package holds. It never reads the content of a package.
 *
 * Usage: node scripts/check-node-modules-clean.mjs [--root DIR]
 *   [--modules-dir NAME] [--forbid NAME]...
 *
 * Exit codes: 0 no forbidden entry, 1 a forbidden entry, 2 the guard could
 * not read the folder or got an unknown option. A check that could not read
 * never reports clean.
 */
import { lstatSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Name of the folder that holds the installed packages, below the root. */
export const DEFAULT_MODULES_DIR = "node_modules";

/** Names that a package folder must not hold. `--forbid` replaces this list. */
export const DEFAULT_FORBIDDEN = [".git"];

/** The entry `path`, or null when it does not exist. A link is not followed. */
function entryOf(path) {
  try {
    return lstatSync(path);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

/** The directory entries of `dir`. An unreadable folder fails with its path. */
function readFolder(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch (error) {
    throw new Error(`cannot read the folder ${dir}: ${error.message}`);
  }
}

/**
 * Find the forbidden entries in the package folders below a root.
 *
 * @param {object} [options]
 * @param {string} [options.root] The folder that holds the modules folder. Default: the current folder.
 * @param {string} [options.modulesDir] Name of the modules folder. Default: `DEFAULT_MODULES_DIR`.
 * @param {string[]} [options.forbidden] Entry names that a package must not hold. Default: `DEFAULT_FORBIDDEN`.
 * @returns {string[]} Paths below the modules folder, with `/` as separator, in sorted order. Empty when the tree is clean.
 * @throws {Error} When a folder cannot be read.
 */
export function findForbiddenEntries(options = {}) {
  const {
    root = process.cwd(),
    modulesDir = DEFAULT_MODULES_DIR,
    forbidden = DEFAULT_FORBIDDEN,
  } = options;
  const found = [];

  const scanPackage = (dir, rel) => {
    for (const name of forbidden) {
      if (entryOf(join(dir, name))) found.push(`${rel}/${name}`);
    }
    const nested = entryOf(join(dir, modulesDir));
    if (nested?.isDirectory())
      scanModules(join(dir, modulesDir), `${rel}/${modulesDir}`);
  };

  const scanModules = (dir, rel) => {
    for (const entry of readFolder(dir)) {
      // A real package is a folder. A link points at a folder that the guard
      // must not enter. A name with a leading dot (.bin, .cache) is no package.
      if (entry.name.startsWith(".") || !entry.isDirectory()) continue;
      const path = join(dir, entry.name);
      const prefix = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.name.startsWith("@")) scanModules(path, prefix);
      else scanPackage(path, prefix);
    }
  };

  scanModules(resolve(root, modulesDir), "");
  return found.sort();
}

/** The text that the command prints for a bad option. */
const USAGE =
  "Usage: check-node-modules-clean.mjs [--root DIR] [--modules-dir NAME] [--forbid NAME]...";

/** Read the command-line options. Returns the options, or an error text. */
function parseArgs(argv) {
  const options = {};
  const forbidden = [];
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (value === undefined) return { error: `${flag} needs a value` };
    if (flag === "--root") options.root = value;
    else if (flag === "--modules-dir") options.modulesDir = value;
    else if (flag === "--forbid") forbidden.push(value);
    else return { error: `unknown option ${flag}` };
  }
  if (forbidden.length > 0) options.forbidden = forbidden;
  return { options };
}

/**
 * Run the guard as a command.
 *
 * @param {string[]} argv The options, without the node and script names.
 * @param {{ out: (text: string) => void, err: (text: string) => void }} io Where the messages go.
 * @returns {number} The exit code.
 */
export function main(argv, io) {
  const parsed = parseArgs(argv);
  if (parsed.error) {
    io.err(`${parsed.error}\n${USAGE}\n`);
    return 2;
  }
  let found;
  try {
    found = findForbiddenEntries(parsed.options);
  } catch (error) {
    io.err(`${error.message}\n`);
    return 2;
  }
  if (found.length > 0) {
    io.err(
      [
        "A package folder below node_modules holds a forbidden entry:",
        ...found.map((path) => `  ${path}`),
        'A "file:" dependency copies the whole folder of a sibling repository.',
        'Use a "link:" dependency, which installs a link and copies nothing.',
        "",
      ].join("\n"),
    );
    return 1;
  }
  io.out("No package folder below node_modules holds a forbidden entry.\n");
  return 0;
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2), {
    out: (text) => process.stdout.write(text),
    err: (text) => process.stderr.write(text),
  });
}

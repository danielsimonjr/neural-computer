/**
 * Tests of the guard `check-node-modules-clean.mjs`: a package folder below
 * `node_modules` must not hold a `.git` entry. The fixtures are small trees in
 * a temporary folder, so the tests need no install and no sibling repository.
 */
import { afterAll, describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { findForbiddenEntries } from "./check-node-modules-clean.mjs";

const SCRIPT = join(
  dirname(fileURLToPath(import.meta.url)),
  "check-node-modules-clean.mjs",
);
const scratch = [];

/** A new empty fixture root that the tests delete at the end. */
function fixtureRoot() {
  const root = mkdtempSync(join(tmpdir(), "nc-guard-"));
  scratch.push(root);
  return root;
}

/** Create the file `path` (and its folders) below `root`. */
function touch(root, path) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, "x");
}

/** Run the guard as a process, as CI runs it. */
function runGuard(...args) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
}

afterAll(() => {
  for (const root of scratch) rmSync(root, { recursive: true, force: true });
});

describe("findForbiddenEntries", () => {
  it("passes a tree whose packages hold no .git entry", () => {
    const root = fixtureRoot();
    touch(root, "node_modules/alpha/package.json");
    touch(root, "node_modules/@scope/beta/package.json");
    touch(root, "node_modules/.bin/tool");
    expect(findForbiddenEntries({ root })).toEqual([]);
  });

  it("reports a package that holds a .git folder", () => {
    const root = fixtureRoot();
    touch(root, "node_modules/alpha/package.json");
    touch(root, "node_modules/alpha/.git/HEAD");
    expect(findForbiddenEntries({ root })).toEqual(["alpha/.git"]);
  });

  it("reports a scoped package that holds a .git file", () => {
    const root = fixtureRoot();
    touch(root, "node_modules/@scope/beta/.git");
    expect(findForbiddenEntries({ root })).toEqual(["@scope/beta/.git"]);
  });

  it("reports a package below the node_modules folder of another package", () => {
    const root = fixtureRoot();
    touch(root, "node_modules/alpha/node_modules/gamma/.git/HEAD");
    expect(findForbiddenEntries({ root })).toEqual([
      "alpha/node_modules/gamma/.git",
    ]);
  });

  it("does not follow a link: a linked sibling repository keeps its .git", () => {
    const root = fixtureRoot();
    const sibling = fixtureRoot();
    touch(sibling, "package.json");
    touch(sibling, ".git/HEAD");
    mkdirSync(join(root, "node_modules"));
    symlinkSync(sibling, join(root, "node_modules", "linked"), "junction");
    expect(findForbiddenEntries({ root })).toEqual([]);
  });

  it("fails loudly when the modules folder is missing", () => {
    const root = fixtureRoot();
    expect(() => findForbiddenEntries({ root })).toThrow(/node_modules/);
  });

  it("reads the folder name and the forbidden names from its options", () => {
    const root = fixtureRoot();
    touch(root, "vendor/alpha/.hg/store");
    touch(root, "vendor/alpha/.git/HEAD");
    expect(
      findForbiddenEntries({ root, modulesDir: "vendor", forbidden: [".hg"] }),
    ).toEqual(["alpha/.hg"]);
  });
});

describe("check-node-modules-clean command", () => {
  it("exits 0 on a clean tree", () => {
    const root = fixtureRoot();
    touch(root, "node_modules/alpha/package.json");
    const r = runGuard("--root", root);
    expect(r.status).toBe(0);
  });

  it("exits 1 and names the path when a package holds a .git folder", () => {
    const root = fixtureRoot();
    touch(root, "node_modules/alpha/.git/HEAD");
    const r = runGuard("--root", root);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("alpha");
    expect(r.stderr).toContain(".git");
  });

  it("exits 2 when the modules folder is missing", () => {
    const root = fixtureRoot();
    const r = runGuard("--root", root);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("node_modules");
  });

  it("exits 2 on an unknown option", () => {
    const r = runGuard("--no-such-option");
    expect(r.status).toBe(2);
  });
});

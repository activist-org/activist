// SPDX-License-Identifier: AGPL-3.0-or-later
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const frontendDir = resolve(__dirname, "..");

/**
 * Parse a semantic version string into comparable parts.
 * @param {string} raw
 */
function parseSemver(raw) {
  const match = raw.trim().match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/);
  if (!match) {
    throw new Error(`Invalid semver version: ${raw}`);
  }
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ?? null,
  };
}

/**
 * Compare two semver versions (-1, 0, 1).
 * @param {string} aRaw
 * @param {string} bRaw
 */
function compareSemver(aRaw, bRaw) {
  const a = parseSemver(aRaw);
  const b = parseSemver(bRaw);
  if (a.major !== b.major) return a.major < b.major ? -1 : 1;
  if (a.minor !== b.minor) return a.minor < b.minor ? -1 : 1;
  if (a.patch !== b.patch) return a.patch < b.patch ? -1 : 1;
  if (a.prerelease === b.prerelease) return 0;
  if (a.prerelease === null) return 1;
  if (b.prerelease === null) return -1;
  return a.prerelease < b.prerelease ? -1 : 1;
}

/**
 * Parse a Yarn Berry lockfile into package entries.
 * @param {string} lockContent
 */
function parseYarnLock(lockContent) {
  const entries = [];
  const lines = lockContent.split(/\r?\n/);
  let current = null;
  let inDependencies = false;

  for (const line of lines) {
    if (!line || line.startsWith("#")) {
      if (!line && current) {
        entries.push(current);
        current = null;
      }
      inDependencies = false;
      continue;
    }

    if (!line.startsWith(" ")) {
      if (current) {
        entries.push(current);
      }
      const header = line.endsWith(":") ? line.slice(0, -1) : line;
      const unquoted =
        header.startsWith('"') && header.endsWith('"')
          ? header.slice(1, -1)
          : header;
      if (unquoted === "__metadata") {
        current = null;
        inDependencies = false;
        continue;
      }
      current = {
        descriptors: unquoted.split(", ").map((d) => d.trim()),
        version: null,
        dependencies: {},
      };
      inDependencies = false;
      continue;
    }

    if (!current) continue;

    if (line.startsWith("  dependencies:")) {
      inDependencies = true;
      continue;
    }

    if (inDependencies) {
      if (line.startsWith("    ")) {
        const depMatch = line
          .trim()
          .match(/^("?[^":]+"?):\s*(?:"([^"]*)"|(.*))$/);
        if (depMatch) {
          const depName = depMatch[1].replace(/^"|"$/g, "");
          const depRange = (depMatch[2] ?? depMatch[3] ?? "").trim();
          current.dependencies[depName] = depRange;
        }
        continue;
      }
      inDependencies = false;
    }

    const versionMatch = line.match(/^ {2}version:\s*"?([^"\s]+)"?$/);
    if (versionMatch) {
      current.version = versionMatch[1];
    }
  }

  if (current) {
    entries.push(current);
  }

  return entries;
}

/**
 * Extract package name (handling @scope/name) and optional range from a descriptor.
 * @param {string} descriptor
 */
function splitPackageDescriptor(descriptor) {
  const atIdx = descriptor.startsWith("@")
    ? descriptor.indexOf("@", descriptor.indexOf("/") + 1)
    : descriptor.indexOf("@");
  if (atIdx === -1) {
    return { name: descriptor, range: null };
  }
  return {
    name: descriptor.slice(0, atIdx),
    range: descriptor.slice(atIdx + 1),
  };
}

/**
 * Parse a Yarn resolution key into parent package name (if scoped) and target package name.
 * @param {string} key
 */
function parseResolutionKey(key) {
  const parts = [];
  let i = 0;
  while (i < key.length) {
    if (key[i] === "@") {
      const slashIdx = key.indexOf("/", i);
      const nextSlash = slashIdx === -1 ? -1 : key.indexOf("/", slashIdx + 1);
      if (nextSlash === -1) {
        parts.push(key.slice(i));
        break;
      }
      parts.push(key.slice(i, nextSlash));
      i = nextSlash + 1;
    } else {
      const nextSlash = key.indexOf("/", i);
      if (nextSlash === -1) {
        parts.push(key.slice(i));
        break;
      }
      parts.push(key.slice(i, nextSlash));
      i = nextSlash + 1;
    }
  }

  const target = splitPackageDescriptor(parts[parts.length - 1]);
  const parent =
    parts.length >= 2 ? splitPackageDescriptor(parts[parts.length - 2]) : null;

  return {
    parentName: parent ? parent.name : null,
    targetName: target.name,
    targetRange: target.range,
  };
}

/**
 * Resolve the locked version(s) of `targetDep` required by `parentPkg` in Yarn Berry.
 * @param {string} parentPkg
 * @param {string} targetDep
 */
function resolveDependencyVersions(parentPkg, targetDep) {
  const pkgJson = JSON.parse(
    readFileSync(resolve(frontendDir, "package.json"), "utf8")
  );
  const lockEntries = parseYarnLock(
    readFileSync(resolve(frontendDir, "yarn.lock"), "utf8")
  );
  const resolutions = pkgJson.resolutions ?? {};

  const byDescriptor = new Map();
  for (const entry of lockEntries) {
    for (const descriptor of entry.descriptors) {
      byDescriptor.set(descriptor, entry);
    }
  }

  const parentEntries = lockEntries.filter((entry) =>
    entry.descriptors.some((d) => splitPackageDescriptor(d).name === parentPkg)
  );

  const resolved = [];

  for (const parentEntry of parentEntries) {
    const declaredRange = parentEntry.dependencies[targetDep];
    if (!declaredRange) continue;

    let scopedResValue = null;
    let globalResValue = null;
    for (const [resKey, resValue] of Object.entries(resolutions)) {
      const parsed = parseResolutionKey(resKey);
      if (parsed.targetName !== targetDep) continue;
      if (
        parsed.targetRange &&
        declaredRange !== parsed.targetRange &&
        declaredRange !== `npm:${parsed.targetRange}`
      ) {
        continue;
      }
      if (parsed.parentName === parentPkg || parsed.parentName === "**") {
        scopedResValue = resValue;
      } else if (parsed.parentName === null) {
        globalResValue = resValue;
      }
    }

    const effectiveRange = scopedResValue ?? globalResValue ?? declaredRange;
    const effectiveDescriptor = effectiveRange.includes(":")
      ? `${targetDep}@${effectiveRange}`
      : `${targetDep}@npm:${effectiveRange}`;

    const targetEntry =
      byDescriptor.get(effectiveDescriptor) ??
      byDescriptor.get(`${targetDep}@${declaredRange}`);

    if (targetEntry?.version) {
      resolved.push({
        parentVersion: parentEntry.version,
        dependencyVersion: targetEntry.version,
      });
    }
  }

  return resolved;
}

describe("frontend dependency audit (#2556)", () => {
  it("resolves minimatch for readdir-glob outside vulnerable ranges (>=7.0.0 <=11.0.7)", () => {
    const resolved = resolveDependencyVersions("readdir-glob", "minimatch");
    assert.ok(
      resolved.length > 0,
      "Expected at least one resolved minimatch entry for readdir-glob in frontend/yarn.lock"
    );
    for (const { parentVersion, dependencyVersion } of resolved) {
      const isVulnerable =
        compareSemver(dependencyVersion, "7.0.0") >= 0 &&
        compareSemver(dependencyVersion, "11.0.7") <= 0;
      assert.equal(
        isVulnerable,
        false,
        `readdir-glob@${parentVersion} resolves vulnerable minimatch@${dependencyVersion} (GHSA-g3hv-75wg-m249 / GHSA-c859-jr93-m5j4)`
      );
    }
  });

  it("resolves tar for @mapbox/node-pre-gyp outside vulnerable range (<8.0.2)", () => {
    const resolved = resolveDependencyVersions("@mapbox/node-pre-gyp", "tar");
    assert.ok(
      resolved.length > 0,
      "Expected at least one resolved tar entry for @mapbox/node-pre-gyp in frontend/yarn.lock"
    );
    for (const { parentVersion, dependencyVersion } of resolved) {
      const isVulnerable = compareSemver(dependencyVersion, "8.0.2") < 0;
      assert.equal(
        isVulnerable,
        false,
        `@mapbox/node-pre-gyp@${parentVersion} resolves vulnerable tar@${dependencyVersion} (GHSA-7c32-79xj-j3jp and related node-tar advisories)`
      );
    }
  });
});

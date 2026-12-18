// SPDX-License-Identifier: AGPL-3.0-or-later
/** Reads another branch's frontend/ folder, for comparing coverage with it. */

import { execFileSync } from "child_process";
import { existsSync, mkdtempSync, rmSync, symlinkSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

import { FRONTEND_DIR } from "./paths.mjs";

function git(args, options = {}) {
  return execFileSync("git", args, {
    cwd: FRONTEND_DIR,
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 512 * 1024 * 1024,
    ...options,
  });
}

function isCommit(ref) {
  // A ref starting with "-" would be read as a git option.
  if (ref.startsWith("-")) return false;
  try {
    git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
    return true;
  } catch {
    return false;
  }
}

/** Throws a message that says how to fix it when `ref` is not a commit here. */
function assertCommit(ref) {
  if (!isCommit(ref)) {
    throw new Error(
      `Cannot find "${ref}" to compare with. Fetch it first, for example:\n  git fetch origin main\nor name another branch: yarn test:e2e:coverage:gate upstream/main`
    );
  }
}

/**
 * Unpacks `frontend/` as it is at `ref` into a temporary folder, sharing this
 * checkout's installed packages so Playwright can list its tests. Returns the
 * folder and a function that deletes it.
 */
export function checkOutFrontendAt(ref) {
  assertCommit(ref);
  const root = git(["rev-parse", "--show-toplevel"], {
    encoding: "utf8",
  }).trim();
  const tempDir = mkdtempSync(join(tmpdir(), "e2e-coverage-base-"));
  const cleanup = () => rmSync(tempDir, { recursive: true, force: true });
  try {
    const archive = git(["archive", "--format=tar", ref, "--", "frontend"], {
      cwd: root,
    });
    execFileSync("tar", ["-x", "-C", tempDir], { input: archive });
    const frontendDir = join(tempDir, "frontend");
    // Not tracked by git, so borrow them: packages, and the tsconfig Nuxt generates.
    for (const name of ["node_modules", ".nuxt"]) {
      if (existsSync(join(FRONTEND_DIR, name))) {
        symlinkSync(
          join(FRONTEND_DIR, name),
          join(frontendDir, name),
          "junction"
        );
      }
    }
    return { frontendDir, cleanup };
  } catch (err) {
    cleanup();
    throw err;
  }
}

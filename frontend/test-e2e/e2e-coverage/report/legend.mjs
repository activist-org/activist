// SPDX-License-Identifier: AGPL-3.0-or-later
/** Plain-text list of the area and kind codes, shown in reports and error messages. */

import { CATEGORIES, ID_PREFIXES } from "../catalog/index.mjs";

export function legend() {
  const list = (codes) =>
    Object.entries(codes)
      .map(([code, name]) => `  ${code.padEnd(6)}${name}`)
      .join("\n");
  return `Areas (first part of an id):\n${list(ID_PREFIXES)}\n\nKinds of test (middle part):\n${list(CATEGORIES)}`;
}

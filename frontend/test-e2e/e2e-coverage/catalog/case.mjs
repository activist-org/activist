// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Builder for one catalog row: a behavior the E2E suite promises to protect.
 *
 * Ids look like EF-PERM-01 (event FAQ, permissions, first case):
 *   EF   = area (see id-prefixes.mjs)
 *   PERM = kind of test (see categories.mjs)
 *   01   = sequence within that area and kind
 *
 * A test covers the row by carrying its id as a tag: `{ tag: "@EF-PERM-01" }`.
 * Pass `{ required: false }` to list a known gap without counting it.
 */

export function c(id, name, { required = true } = {}) {
  return { id, name, required };
}

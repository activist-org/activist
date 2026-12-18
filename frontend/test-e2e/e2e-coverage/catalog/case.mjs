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
 * To list a known gap without counting it, pass `{ required: false, reason }`,
 * where `reason` says why it cannot be tested yet. The report shows it.
 */

export function c(id, name, { required = true, reason } = {}) {
  return { id, name, required, reason };
}

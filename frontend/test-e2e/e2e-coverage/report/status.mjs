// SPDX-License-Identifier: AGPL-3.0-or-later
/** How a scored row is labeled, shared by the terminal and Markdown reports. */

const LABELS = {
  covered: "✅ covered",
  partial: "⚠️ skipped",
  missing: "❌ missing",
  deferred: "⏳ deferred",
};

export function statusLabel(row) {
  return LABELS[row.required ? row.status : "deferred"];
}

/** Required rows with no running test: the ones a contributor can pick up. */
export function needsTest(row) {
  return row.required && row.status !== "covered";
}

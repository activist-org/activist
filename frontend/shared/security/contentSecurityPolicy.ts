// SPDX-License-Identifier: AGPL-3.0-or-later

export const getScriptSrcDirective = (isDev: boolean): string[] => [
  "'self'",
  "https:",
  ...(isDev ? ["'unsafe-inline'", "'unsafe-eval'"] : []),
  "'strict-dynamic'",
  "'nonce-{{nonce}}'",
];

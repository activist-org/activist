// SPDX-License-Identifier: AGPL-3.0-or-later
const MAX_ADDRESS_LENGTH = 255;

/**
 * Turns a location search result's name into the address to save.
 * Cards show the text before the first comma, so "10, Downing Street, London"
 * becomes "10 Downing Street, London".
 */
export function formatSearchAddress(displayName: string): string {
  const address = displayName.replace(/^(\d[\w/-]*), /, "$1 ");
  if (address.length <= MAX_ADDRESS_LENGTH) {
    return address;
  }
  const shortened = address.slice(0, MAX_ADDRESS_LENGTH);
  const lastComma = shortened.lastIndexOf(",");
  return lastComma > 0 ? shortened.slice(0, lastComma) : shortened;
}

/**
 * Formatting for amounts, addresses and times shown to clinic staff.
 *
 * Amounts are always `bigint` in the asset's smallest unit (7 decimals for
 * Stellar assets) and never pass through floating point. See docs/SCREENS.md
 * ("Shared behaviour").
 */

export const STELLAR_DECIMALS = 7;

const groupThousands = (digits: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/**
 * Formats an amount in smallest units, e.g. `125000000n` -> `"12.50 USDC"`.
 * Shows at least two decimals and drops trailing zeros beyond them.
 */
export function formatAmount(amount: bigint, code?: string, decimals: number = STELLAR_DECIMALS): string {
  const negative = amount < 0n;
  const abs = negative ? -amount : amount;
  const scale = 10n ** BigInt(decimals);
  const whole = groupThousands((abs / scale).toString());
  let fraction = (abs % scale).toString().padStart(decimals, "0").replace(/0+$/, "");
  if (fraction.length < 2) fraction = fraction.padEnd(Math.min(2, decimals), "0");
  const number = `${negative ? "-" : ""}${whole}${fraction ? `.${fraction}` : ""}`;
  return code ? `${number} ${code}` : number;
}

/**
 * Shortens a Stellar address for display, keeping enough characters to
 * compare with the patient's phone: `GABC…WXYZ`. Anything that is not a
 * 56-character G or C address is returned unchanged.
 */
export function shortAddress(address: string): string {
  if (!/^[GC][A-Z2-7]{55}$/.test(address)) return address;
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

/**
 * A ledger timestamp (seconds since the Unix epoch) as a UTC date and time,
 * e.g. `1767225600n` -> `"2026-01-01 00:00 UTC"`. Settlement days are UTC
 * days, so times are shown in UTC to match them.
 */
export function formatUtcTime(seconds: bigint): string {
  if (seconds < 0n) throw new RangeError(`invalid timestamp ${seconds.toString()}`);
  const iso = new Date(Number(seconds) * 1000).toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

/**
 * An RPC event time (ISO 8601, e.g. `"2026-11-30T13:24:15Z"`) in the same
 * form as `formatUtcTime`.
 */
export function formatEventTime(iso: string): string {
  const millis = Date.parse(iso);
  if (Number.isNaN(millis)) throw new RangeError(`invalid time "${iso}"`);
  return formatUtcTime(BigInt(Math.floor(millis / 1000)));
}

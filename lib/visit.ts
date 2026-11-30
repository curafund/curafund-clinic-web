/**
 * The rules of a visit in /visit/new (docs/SCREENS.md): reading the patient's
 * code, naming services, counting the uses left and hashing the receipt.
 * No network access here.
 */
import { StrKey } from "@stellar/stellar-sdk";
import type { PlanService } from "@/lib/stellar";
import messages from "@/messages/en.json";

const serviceNames: Readonly<Record<string, string>> = messages.services;

/**
 * The patient's address from a scanned or pasted code, or `null` when the
 * text is not a valid Stellar account address (checksum included). The
 * patient app's QR code holds the address and nothing else.
 */
export function readPatientCode(text: string): string | null {
  const address = text.trim().toUpperCase();
  return StrKey.isValidEd25519PublicKey(address) ? address : null;
}

/** The name staff see for a plan's service code; the code itself if unknown. */
export function serviceName(code: string): string {
  return serviceNames[code] ?? code;
}

/** The calendar year in UTC, which the wallet uses for yearly limits. */
export function currentUtcYear(now: Date = new Date()): number {
  return now.getUTCFullYear();
}

export interface ServiceChoice extends PlanService {
  name: string;
  used: number;
  remaining: number;
}

/** The plan's services with this year's uses left; `usage` is by service code. */
export function serviceChoices(services: readonly PlanService[], usage: ReadonlyMap<string, number>): ServiceChoice[] {
  return services.map((service) => {
    const used = usage.get(service.code) ?? 0;
    return { ...service, name: serviceName(service.code), used, remaining: Math.max(service.maxPerYear - used, 0) };
  });
}

/** SHA-256 of the receipt file's bytes, computed in the browser. */
export async function hashReceipt(bytes: ArrayBuffer): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}

export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

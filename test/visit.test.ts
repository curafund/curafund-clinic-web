import { describe, expect, it } from "vitest";
import { currentUtcYear, hashReceipt, readPatientCode, serviceChoices, serviceName, toHex } from "@/lib/visit";

const PATIENT = "GBKVRASEBCR4XREI2TMXF5V6SEYD6HKDOU2DN6VRNX2KL4UVBSTTGO4L";

describe("readPatientCode", () => {
  it("accepts a patient address, ignoring spaces and case", () => {
    expect(readPatientCode(PATIENT)).toBe(PATIENT);
    expect(readPatientCode(`  ${PATIENT.toLowerCase()}\n`)).toBe(PATIENT);
  });

  it("refuses a wrong checksum, a contract id, a secret key and other text", () => {
    expect(readPatientCode(`${PATIENT.slice(0, -1)}A`)).toBeNull();
    expect(readPatientCode("CB24MO77HLJ7CSOJ22BCDFU2HTKCEEUO7JPEIP6TZGEEIYIZGXC74IZ6")).toBeNull();
    expect(readPatientCode("SBTMPYNFH6TCBPSV6TJJBKH2E4XPVFBRSJ46DMBM7NAKSR4VJWEZK5DJ")).toBeNull();
    expect(readPatientCode(`web+stellar:pay?destination=${PATIENT}`)).toBeNull();
    expect(readPatientCode("")).toBeNull();
  });
});

describe("services", () => {
  it("names known service codes and shows unknown ones as they are", () => {
    expect(serviceName("consult")).toBe("General consultation");
    expect(serviceName("xray")).toBe("xray");
  });

  it("counts the uses left this year, never below zero", () => {
    const choices = serviceChoices(
      [
        { code: "consult", price: 50_000_000n, maxPerYear: 6 },
        { code: "malaria_test", price: 20_000_000n, maxPerYear: 4 },
        { code: "xray", price: 90_000_000n, maxPerYear: 1 },
      ],
      new Map([
        ["consult", 2],
        ["xray", 3],
      ]),
    );
    expect(choices.map((choice) => [choice.code, choice.name, choice.used, choice.remaining])).toEqual([
      ["consult", "General consultation", 2, 4],
      ["malaria_test", "Malaria rapid test", 0, 4],
      ["xray", "xray", 3, 0],
    ]);
  });

  it("uses the UTC year", () => {
    expect(currentUtcYear(new Date("2026-12-31T23:30:00-05:00"))).toBe(2027);
    expect(currentUtcYear(new Date("2027-01-01T00:30:00+01:00"))).toBe(2026);
  });
});

describe("hashReceipt", () => {
  it("is the SHA-256 of the file's bytes", async () => {
    const bytes = new TextEncoder().encode("abc");
    expect(toHex(await hashReceipt(bytes.buffer))).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});

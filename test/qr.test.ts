import { describe, expect, it } from "vitest";
import { cameraProblem } from "@/components/visit/QrScanner";
import messages from "@/messages/en.json";

const t = messages.visit.scan;

describe("cameraProblem", () => {
  it("tells staff when the camera is blocked or missing", () => {
    expect(cameraProblem(new DOMException("denied", "NotAllowedError"))).toBe(t.denied);
    expect(cameraProblem(new DOMException("insecure", "SecurityError"))).toBe(t.denied);
    expect(cameraProblem(new DOMException("none", "NotFoundError"))).toBe(t.noCamera);
    expect(cameraProblem(new DOMException("no back camera", "OverconstrainedError"))).toBe(t.noCamera);
  });

  it("falls back to a general message", () => {
    expect(cameraProblem(new DOMException("busy", "NotReadableError"))).toBe(t.failed);
    expect(cameraProblem(new Error("boom"))).toBe(t.failed);
  });
});

import type { Metadata } from "next";
import { SettlementReport } from "@/components/settlement/SettlementReport";
import messages from "@/messages/en.json";

export const metadata: Metadata = { title: `${messages.settlement.title} · ${messages.site.name}` };

export default function SettlementPage() {
  return (
    <main id="main" className="mx-auto max-w-[72rem] px-4 py-10 md:px-8 md:py-12">
      <SettlementReport />
    </main>
  );
}

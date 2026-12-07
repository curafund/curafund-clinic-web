import type { Metadata } from "next";
import { ClaimDetail } from "@/components/claims/ClaimDetail";
import messages from "@/messages/en.json";

export const metadata: Metadata = { title: `${messages.claim.title} · ${messages.site.name}` };

export default async function ClaimPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main id="main" className="mx-auto max-w-[72rem] px-4 py-10 md:px-8 md:py-12">
      <ClaimDetail idText={id} />
    </main>
  );
}

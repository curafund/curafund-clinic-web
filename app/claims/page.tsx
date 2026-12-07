import type { Metadata } from "next";
import { ClaimsList } from "@/components/claims/ClaimsList";
import messages from "@/messages/en.json";

export const metadata: Metadata = { title: `${messages.claims.title} · ${messages.site.name}` };

export default function ClaimsPage() {
  return (
    <main id="main" className="mx-auto max-w-[72rem] px-4 py-10 md:px-8 md:py-12">
      <ClaimsList />
    </main>
  );
}

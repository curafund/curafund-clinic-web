import type { Metadata } from "next";
import { NewVisit } from "@/components/visit/NewVisit";
import messages from "@/messages/en.json";

export const metadata: Metadata = { title: `${messages.visit.title} · ${messages.site.name}` };

export default function NewVisitPage() {
  return (
    <main id="main" className="mx-auto max-w-[72rem] px-4 py-10 md:px-8 md:py-12">
      <NewVisit />
    </main>
  );
}

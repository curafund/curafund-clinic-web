"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useClinicSession } from "@/components/ClinicSession";
import { ConnectPanel } from "@/components/ConnectPanel";
import messages from "@/messages/en.json";

/** Home page sign-in: after the clinic connects, it goes straight to a new visit. */
export function HomeConnect() {
  const { session } = useClinicSession();
  const router = useRouter();
  const justConnected = session.status === "connected" && session.prompted;

  useEffect(() => {
    if (justConnected) router.push("/visit/new");
  }, [justConnected, router]);

  if (session.status === "connected") {
    return (
      <Link href="/visit/new" className="inline-flex min-h-11 items-center rounded-md bg-scrub px-6 font-semibold text-on-scrub">
        {messages.session.startVisit}
      </Link>
    );
  }
  return <ConnectPanel />;
}

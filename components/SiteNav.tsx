"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useClinicSession } from "@/components/ClinicSession";
import { shortAddress } from "@/lib/format";
import messages from "@/messages/en.json";

const t = messages.nav;

const links = [
  { href: "/visit/new", label: t.visit },
  { href: "/claims", label: t.claims },
  { href: "/settlement", label: t.settlement },
] as const;

/** The site header: the app name, and for a connected clinic its pages and address. */
export function SiteNav() {
  const { session, disconnect } = useClinicSession();
  const pathname = usePathname();

  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-[72rem] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 md:px-8">
        <Link href="/" className="flex min-h-11 items-center font-semibold">
          {messages.site.name}
        </Link>
        {session.status === "connected" && (
          <>
            <nav aria-label={t.label} className="flex flex-wrap gap-x-4">
              {links.map((link) => {
                const current = pathname === link.href || pathname.startsWith(`${link.href}/`);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={current ? "page" : undefined}
                    className={`flex min-h-11 items-center underline-offset-4 hover:underline ${current ? "font-semibold text-scrub underline" : ""}`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
            <div className="ml-auto flex items-center gap-3 text-sm">
              <span className="text-chart">
                {t.signedInAs} <span className="font-mono text-ink">{shortAddress(session.signer.address)}</span>
              </span>
              <button type="button" onClick={disconnect} className="min-h-11 rounded-md border border-line px-3">
                {t.disconnect}
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}

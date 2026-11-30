import type { ClaimStatus } from "@/lib/stellar";
import messages from "@/messages/en.json";

const styles: Record<ClaimStatus, string> = {
  Pending: "border-iodine text-iodine",
  Paid: "border-scrub text-scrub",
  Rejected: "border-pulse text-pulse",
};

/** A claim's status as a word in its colour; the word alone carries the meaning. */
export function StatusChip({ status }: { status: ClaimStatus | null }) {
  if (!status) return <span className="text-sm text-chart">{messages.claims.status.unknown}</span>;
  return (
    <span className={`inline-block rounded-sm border px-2 py-0.5 text-sm font-semibold transition-colors duration-200 ${styles[status]}`}>
      {messages.claims.status[status]}
    </span>
  );
}

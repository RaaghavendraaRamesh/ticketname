import { Ban, CircleCheck, Tag, UserCheck } from "lucide-react";
import type { Database } from "@/lib/database.types";

export type TicketStatus = Database["public"]["Enums"]["ticket_status"];

const STATUSES = {
  active: { label: "Active", Icon: CircleCheck, style: "bg-[#dcf5e6] text-valid" },
  listed: { label: "Listed for resale", Icon: Tag, style: "bg-[#ffecc7] text-warn" },
  used: { label: "Used", Icon: UserCheck, style: "bg-line text-ink" },
  cancelled: { label: "Cancelled", Icon: Ban, style: "bg-[#fde3e3] text-invalid" },
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  const { label, Icon, style } = STATUSES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold whitespace-nowrap ${style}`}>
      <Icon size={15} aria-hidden /> {label}
    </span>
  );
}

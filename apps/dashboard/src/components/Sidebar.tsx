import { useEffect, useState } from "react";
import NavItem from "./NavItem";
import RailStatus from "./RailStatus";
import { api, type StatusResponse } from "../lib/api";

const NAV = [
  { to: "/", label: "Overview" },
  { to: "/transactions", label: "Transactions" },
  { to: "/mandates", label: "Mandates" },
  { to: "/agents", label: "Agents" },
  { to: "/settings", label: "Settings" },
];

const RAIL_LABELS: Record<string, string> = {
  x402: "x402",
  lightning: "Lightning",
  stripe: "Stripe",
  upi: "UPI",
};

export default function Sidebar() {
  const [status, setStatus] = useState<StatusResponse | null>(null);

  useEffect(() => {
    api.status().then(setStatus).catch(() => {});
  }, []);

  const activeRails = new Set(status?.rails.map((r) => r.name) ?? []);

  return (
    <aside className="fixed top-0 left-0 h-full w-[200px] bg-bg-secondary border-r border-border flex flex-col">
      <div className="px-3 py-4">
        <span className="text-base font-semibold text-text-primary">
          PayRouter
        </span>
      </div>

      <nav className="flex-1 py-2 space-y-0.5">
        {NAV.map((item) => (
          <NavItem key={item.to} {...item} />
        ))}
      </nav>

      <div className="border-t border-border py-2">
        <div className="px-3 py-1">
          <span className="text-xs text-text-tertiary uppercase tracking-wider">
            Rails
          </span>
        </div>
        {Object.entries(RAIL_LABELS).map(([key, label]) => (
          <RailStatus key={key} name={label} active={activeRails.has(key)} />
        ))}
      </div>

      <div className="px-3 py-3 border-t border-border">
        <span className="text-xs text-text-tertiary">
          v{status?.version ?? "0.1.0"}
        </span>
      </div>
    </aside>
  );
}

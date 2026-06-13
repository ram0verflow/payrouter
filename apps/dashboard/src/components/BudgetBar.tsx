import { formatCurrency } from "../lib/format";

export default function BudgetBar({
  label,
  spent,
  limit,
}: {
  label: string;
  spent: number;
  limit: number;
}) {
  const pct = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
  const color =
    pct > 100
      ? "bg-status-failed"
      : pct > 80
        ? "bg-status-pending"
        : "bg-accent";

  return (
    <div className="bg-bg-secondary border border-border rounded p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-text-primary">{label}</span>
        <span className="text-sm font-mono text-text-secondary">
          {formatCurrency(spent)} / {formatCurrency(limit)}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1 h-1.5 bg-bg-tertiary rounded-sm overflow-hidden">
          <div
            className={`h-full ${color} rounded-sm`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="text-xs font-mono text-text-secondary w-8 text-right">
          {Math.round(pct)}%
        </span>
      </div>
    </div>
  );
}

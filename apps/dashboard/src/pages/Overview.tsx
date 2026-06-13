import { useEffect, useState } from "react";
import StatCard from "../components/StatCard";
import SpendChart from "../components/SpendChart";
import BudgetBar from "../components/BudgetBar";
import LoadingBar from "../components/LoadingBar";
import { api, type Transaction, type BudgetResponse } from "../lib/api";
import { formatCurrency, formatTime } from "../lib/format";

export default function Overview() {
  const [budget, setBudget] = useState<BudgetResponse | null>(null);
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.budget(),
      api.transactions({ limit: 10 }),
    ])
      .then(([b, t]) => {
        setBudget(b);
        setTxs(t.transactions);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const dailySpent = budget?.daily_spent ?? 0;
  const monthlySpent = budget?.monthly_spent ?? 0;
  const txCount = txs.length;

  const chartData = generateChartData(txs);

  const defaultMandate = budget?.mandates?.["default"];
  const dailyLimit = defaultMandate?.daily_limit ?? 100;
  const monthlyLimit = defaultMandate?.monthly_limit;

  return (
    <div>
      <LoadingBar loading={loading} />
      <h1 className="text-xl font-medium text-text-primary mb-6">Overview</h1>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard
          label="Today"
          value={formatCurrency(dailySpent)}
          subtitle={`${txCount} txns`}
        />
        <StatCard
          label="This week"
          value={formatCurrency(dailySpent)}
          subtitle={`${txCount} txns`}
        />
        <StatCard
          label="This month"
          value={formatCurrency(monthlySpent)}
          subtitle={`${txCount} txns`}
        />
      </div>

      <div className="mb-6">
        <SpendChart data={chartData} />
      </div>

      <div className="mb-6 space-y-3">
        <div className="text-sm text-text-secondary mb-2">
          Budget utilization
        </div>
        <BudgetBar label="Default mandate" spent={dailySpent} limit={dailyLimit} />
        {monthlyLimit != null && (
          <BudgetBar
            label="Monthly limit"
            spent={monthlySpent}
            limit={monthlyLimit}
          />
        )}
      </div>

      <div>
        <div className="text-sm text-text-secondary mb-3">
          Recent transactions
        </div>
        {txs.length === 0 ? (
          <div className="bg-bg-secondary border border-border rounded p-8 text-center">
            <span className="text-sm text-text-secondary">
              No transactions yet.
            </span>
          </div>
        ) : (
          <div className="bg-bg-secondary border border-border rounded overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-4 py-2 text-xs text-text-tertiary uppercase tracking-wider font-medium">
                    Time
                  </th>
                  <th className="text-left px-4 py-2 text-xs text-text-tertiary uppercase tracking-wider font-medium">
                    Merchant
                  </th>
                  <th className="text-left px-4 py-2 text-xs text-text-tertiary uppercase tracking-wider font-medium">
                    Rail
                  </th>
                  <th className="text-left px-4 py-2 text-xs text-text-tertiary uppercase tracking-wider font-medium">
                    Status
                  </th>
                  <th className="text-right px-4 py-2 text-xs text-text-tertiary uppercase tracking-wider font-medium">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {txs.map((tx) => (
                  <tr
                    key={tx.id}
                    className="border-b border-border last:border-0 hover:bg-bg-tertiary"
                  >
                    <td className="px-4 py-2 text-sm font-mono text-text-secondary">
                      {formatTime(tx.created_at)}
                    </td>
                    <td className="px-4 py-2 text-sm text-text-primary">
                      {tx.merchant}
                    </td>
                    <td className="px-4 py-2 text-sm text-text-secondary">
                      {tx.rail}
                    </td>
                    <td className="px-4 py-2 text-sm">
                      <StatusText status={tx.status} />
                    </td>
                    <td className="px-4 py-2 text-sm font-mono text-text-primary text-right">
                      {formatCurrency(tx.amount, tx.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatusText({ status }: { status: string }) {
  const color =
    status === "completed"
      ? "text-accent"
      : status === "pending"
        ? "text-status-pending"
        : status === "failed"
          ? "text-status-failed"
          : "text-text-secondary";
  return <span className={color}>{status}</span>;
}

function generateChartData(_txs: Transaction[]) {
  const days: Array<{ date: string; amount: number }> = [];
  const now = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    days.push({
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      amount: 0,
    });
  }
  return days;
}

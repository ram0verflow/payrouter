import { useEffect, useState } from "react";
import LoadingBar from "../components/LoadingBar";
import BudgetBar from "../components/BudgetBar";
import { api, type BudgetResponse } from "../lib/api";

export default function Mandates() {
  const [budget, setBudget] = useState<BudgetResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);

  useEffect(() => {
    api
      .budget()
      .then(setBudget)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const mandates = budget?.mandates ?? {};

  return (
    <div>
      <LoadingBar loading={loading} />
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-medium text-text-primary">Mandates</h1>
      </div>

      {Object.keys(mandates).length === 0 ? (
        <div className="bg-bg-secondary border border-border rounded p-8 text-center">
          <span className="text-sm text-text-secondary">
            {loading ? "Loading..." : "No mandates configured."}
          </span>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(mandates).map(([name, mandate]) => (
            <MandateCard
              key={name}
              name={name}
              mandate={mandate}
              dailySpent={budget?.daily_spent ?? 0}
              monthlySpent={budget?.monthly_spent ?? 0}
              isEditing={editing === name}
              onEdit={() => setEditing(editing === name ? null : name)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

type MandateData = BudgetResponse["mandates"][string];

function MandateCard({
  name,
  mandate,
  dailySpent,
  monthlySpent,
  isEditing,
  onEdit,
}: {
  name: string;
  mandate: MandateData;
  dailySpent: number;
  monthlySpent: number;
  isEditing: boolean;
  onEdit: () => void;
}) {
  return (
    <div className="bg-bg-secondary border border-border rounded p-4">
      <div className="flex items-center justify-between mb-4">
        <span className="text-lg font-medium text-text-primary capitalize">
          {name}
        </span>
        <span className="text-sm text-accent">Active</span>
      </div>

      <div className="space-y-3 mb-4">
        {mandate.daily_limit != null && (
          <BudgetBar
            label="Daily"
            spent={dailySpent}
            limit={mandate.daily_limit}
          />
        )}
        {mandate.per_transaction_limit != null && (
          <div className="flex items-center justify-between px-4 py-2 bg-bg-primary border border-border rounded">
            <span className="text-sm text-text-secondary">Per-tx</span>
            <span className="text-sm font-mono text-text-secondary">
              limit ${mandate.per_transaction_limit.toFixed(2)}
            </span>
          </div>
        )}
        {mandate.monthly_limit != null && (
          <BudgetBar
            label="Monthly"
            spent={monthlySpent}
            limit={mandate.monthly_limit}
          />
        )}
      </div>

      <div className="space-y-1.5 text-sm">
        <Row
          label="Categories"
          value={mandate.allowed_categories.join(", ")}
        />
        <Row
          label="Merchants"
          value={mandate.allowed_merchants.join(", ")}
        />
        <Row label="Rails" value={mandate.allowed_rails.join(", ")} />
        {mandate.blocked_categories.length > 0 && (
          <Row
            label="Blocked categories"
            value={mandate.blocked_categories.join(", ")}
          />
        )}
        {mandate.blocked_merchants.length > 0 && (
          <Row
            label="Blocked merchants"
            value={mandate.blocked_merchants.join(", ")}
          />
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-border">
        <button
          onClick={onEdit}
          className="text-sm text-text-secondary hover:text-accent"
        >
          {isEditing ? "Close" : "Edit"}
        </button>
      </div>

      {isEditing && (
        <div className="mt-3 pt-3 border-t border-border text-sm text-text-tertiary">
          Mandate editing will be available via the REST API. Use PUT
          /api/v1/config to update mandates.
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-text-secondary">{label}</span>
      <span className="text-text-primary font-mono">{value}</span>
    </div>
  );
}

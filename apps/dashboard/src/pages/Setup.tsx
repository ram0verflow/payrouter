import { useState } from "react";

const STEPS = ["rails", "budget", "done"] as const;
type Step = (typeof STEPS)[number];

interface RailForm {
  x402: { enabled: boolean; wallet_private_key: string; network: string };
  lightning: { enabled: boolean; nwc_connection: string };
  stripe: { enabled: boolean; secret_key: string };
  upi: { enabled: boolean; provider: string; api_key: string; api_secret: string };
}

interface BudgetForm {
  daily_limit: string;
  per_transaction_limit: string;
  monthly_limit: string;
}

export default function Setup() {
  const [step, setStep] = useState<Step>("rails");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedPath, setSavedPath] = useState<string | null>(null);

  const [rails, setRails] = useState<RailForm>({
    x402: { enabled: false, wallet_private_key: "", network: "base-sepolia" },
    lightning: { enabled: false, nwc_connection: "" },
    stripe: { enabled: false, secret_key: "" },
    upi: { enabled: false, provider: "razorpay", api_key: "", api_secret: "" },
  });

  const [budget, setBudget] = useState<BudgetForm>({
    daily_limit: "100",
    per_transaction_limit: "50",
    monthly_limit: "",
  });

  const hasAnyRail = rails.x402.enabled || rails.lightning.enabled || rails.stripe.enabled || rails.upi.enabled;

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const body = {
        rails: {
          x402: {
            enabled: rails.x402.enabled,
            wallet_private_key: rails.x402.wallet_private_key || undefined,
            network: rails.x402.network,
          },
          lightning: {
            enabled: rails.lightning.enabled,
            nwc_connection: rails.lightning.nwc_connection || undefined,
          },
          stripe: {
            enabled: rails.stripe.enabled,
            secret_key: rails.stripe.secret_key || undefined,
          },
          upi: {
            enabled: rails.upi.enabled,
            provider: rails.upi.provider,
            api_key: rails.upi.api_key || undefined,
            api_secret: rails.upi.api_secret || undefined,
          },
        },
        mandates: {
          default: {
            daily_limit: budget.daily_limit ? Number(budget.daily_limit) : undefined,
            per_transaction_limit: budget.per_transaction_limit ? Number(budget.per_transaction_limit) : undefined,
            monthly_limit: budget.monthly_limit ? Number(budget.monthly_limit) : undefined,
            allowed_categories: ["*"],
            blocked_categories: [],
            allowed_merchants: ["*"],
            blocked_merchants: [],
            allowed_rails: ["*"],
          },
        },
      };
      const res = await fetch("/api/v1/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.saved) {
        setSavedPath(data.path);
        setStep("done");
      } else {
        setError(data.error ?? "Failed to save configuration");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
    }
    setSaving(false);
  };

  return (
    <div className="min-h-screen bg-bg-primary flex items-start justify-center pt-[10vh]">
      <div className="w-full max-w-xl px-6">
        <div className="mb-8">
          <h1 className="text-xl font-medium text-text-primary">PayRouter Setup</h1>
          <p className="text-sm text-text-secondary mt-1">
            Configure your payment rails and agent budget.
          </p>
        </div>

        <div className="flex gap-6 mb-8 text-sm">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <span className={`font-mono ${step === s ? "text-accent" : "text-text-tertiary"}`}>
                {i + 1}
              </span>
              <span className={step === s ? "text-text-primary" : "text-text-tertiary"}>
                {s === "rails" ? "Payment Rails" : s === "budget" ? "Budget" : "Done"}
              </span>
            </div>
          ))}
        </div>

        {step === "rails" && (
          <div className="space-y-4">
            <RailSection
              title="x402 (Stablecoins)"
              description="Permissionless stablecoin payments on Base via the x402 protocol."
              enabled={rails.x402.enabled}
              onToggle={(v) => setRails({ ...rails, x402: { ...rails.x402, enabled: v } })}
            >
              <Input
                label="Private key"
                type="password"
                placeholder="0x..."
                value={rails.x402.wallet_private_key}
                onChange={(v) => setRails({ ...rails, x402: { ...rails.x402, wallet_private_key: v } })}
              />
              <Select
                label="Network"
                value={rails.x402.network}
                options={[
                  { value: "base-sepolia", label: "Base Sepolia (testnet)" },
                  { value: "base", label: "Base (mainnet)" },
                ]}
                onChange={(v) => setRails({ ...rails, x402: { ...rails.x402, network: v } })}
              />
            </RailSection>

            <RailSection
              title="Lightning"
              description="Bitcoin Lightning payments via Nostr Wallet Connect."
              enabled={rails.lightning.enabled}
              onToggle={(v) => setRails({ ...rails, lightning: { ...rails.lightning, enabled: v } })}
            >
              <Input
                label="NWC connection string"
                type="password"
                placeholder="nostr+walletconnect://..."
                value={rails.lightning.nwc_connection}
                onChange={(v) => setRails({ ...rails, lightning: { ...rails.lightning, nwc_connection: v } })}
              />
            </RailSection>

            <RailSection
              title="Stripe"
              description="Card payments via Stripe Shared Payment Tokens."
              enabled={rails.stripe.enabled}
              onToggle={(v) => setRails({ ...rails, stripe: { ...rails.stripe, enabled: v } })}
            >
              <Input
                label="Secret key"
                type="password"
                placeholder="sk_test_..."
                value={rails.stripe.secret_key}
                onChange={(v) => setRails({ ...rails, stripe: { ...rails.stripe, secret_key: v } })}
              />
            </RailSection>

            <RailSection
              title="UPI (Razorpay)"
              description="UPI Reserve Pay for Indian Rupee payments."
              enabled={rails.upi.enabled}
              onToggle={(v) => setRails({ ...rails, upi: { ...rails.upi, enabled: v } })}
            >
              <Input
                label="API key"
                type="password"
                placeholder="rzp_test_..."
                value={rails.upi.api_key}
                onChange={(v) => setRails({ ...rails, upi: { ...rails.upi, api_key: v } })}
              />
              <Input
                label="API secret"
                type="password"
                placeholder=""
                value={rails.upi.api_secret}
                onChange={(v) => setRails({ ...rails, upi: { ...rails.upi, api_secret: v } })}
              />
            </RailSection>

            <div className="pt-4 flex justify-end">
              <button
                disabled={!hasAnyRail}
                onClick={() => setStep("budget")}
                className="bg-accent text-white text-sm font-medium px-4 py-2 rounded-sm disabled:opacity-30 hover:bg-accent-dim"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {step === "budget" && (
          <div className="space-y-4">
            <div className="bg-bg-secondary border border-border rounded p-4 space-y-4">
              <div className="text-sm text-text-secondary">
                Set spending limits for AI agents. All limits are in USD equivalent.
              </div>
              <Input
                label="Daily limit"
                placeholder="100"
                value={budget.daily_limit}
                onChange={(v) => setBudget({ ...budget, daily_limit: v })}
                mono
              />
              <Input
                label="Per-transaction limit"
                placeholder="50"
                value={budget.per_transaction_limit}
                onChange={(v) => setBudget({ ...budget, per_transaction_limit: v })}
                mono
              />
              <Input
                label="Monthly limit (optional)"
                placeholder=""
                value={budget.monthly_limit}
                onChange={(v) => setBudget({ ...budget, monthly_limit: v })}
                mono
              />
            </div>

            {error && (
              <div className="text-sm text-status-failed">{error}</div>
            )}

            <div className="pt-4 flex justify-between">
              <button
                onClick={() => setStep("rails")}
                className="text-sm text-text-secondary hover:text-text-primary"
              >
                Back
              </button>
              <button
                onClick={save}
                disabled={saving}
                className="bg-accent text-white text-sm font-medium px-4 py-2 rounded-sm hover:bg-accent-dim disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save configuration"}
              </button>
            </div>
          </div>
        )}

        {step === "done" && (
          <div className="bg-bg-secondary border border-border rounded p-6">
            <div className="text-sm text-accent mb-4">Configuration saved</div>
            <div className="text-sm text-text-secondary space-y-3">
              <p>
                Config written to{" "}
                <span className="font-mono text-text-primary">{savedPath}</span>
              </p>
              <p>
                Restart the PayRouter server to apply changes:
              </p>
              <pre className="bg-bg-primary border border-border rounded p-3 text-sm font-mono text-text-primary">
                pnpm --filter @payrouter/server start
              </pre>
              <p>
                Then connect your AI agent to the MCP endpoint:
              </p>
              <pre className="bg-bg-primary border border-border rounded p-3 text-sm font-mono text-text-primary overflow-x-auto">
{`{
  "mcpServers": {
    "payrouter": {
      "url": "http://localhost:3001/mcp"
    }
  }
}`}
              </pre>
            </div>
            <div className="pt-4">
              <a
                href="/"
                className="text-sm text-accent hover:underline"
              >
                Go to dashboard
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function RailSection({
  title,
  description,
  enabled,
  onToggle,
  children,
}: {
  title: string;
  description: string;
  enabled: boolean;
  onToggle: (v: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-bg-secondary border border-border rounded p-4">
      <div className="flex items-center justify-between mb-1">
        <span className="text-base text-text-primary">{title}</span>
        <button
          onClick={() => onToggle(!enabled)}
          className={`text-xs px-2 py-0.5 rounded-sm border ${
            enabled
              ? "border-accent text-accent bg-accent-subtle"
              : "border-border text-text-tertiary hover:border-border-hover"
          }`}
        >
          {enabled ? "enabled" : "off"}
        </button>
      </div>
      <div className="text-xs text-text-tertiary mb-3">{description}</div>
      {enabled && <div className="space-y-3 pt-2 border-t border-border">{children}</div>}
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  mono,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  mono?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs text-text-secondary mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full bg-bg-input border border-border rounded-sm text-sm px-3 py-1.5 text-text-primary placeholder:text-text-tertiary ${
          mono ? "font-mono" : ""
        }`}
      />
    </div>
  );
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="block text-xs text-text-secondary mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-bg-input border border-border rounded-sm text-sm px-3 py-1.5 text-text-primary"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

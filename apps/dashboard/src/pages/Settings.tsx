import { useEffect, useState } from "react";
import LoadingBar from "../components/LoadingBar";
import ConfirmInline from "../components/ConfirmInline";
import { api, type ConfigResponse, type RailHealth } from "../lib/api";

const RAIL_DISPLAY: Record<string, string> = {
  x402: "x402",
  lightning: "Lightning",
  stripe: "Stripe",
  upi: "UPI (Razorpay)",
};

export default function Settings() {
  const [config, setConfig] = useState<ConfigResponse | null>(null);
  const [rails, setRails] = useState<RailHealth[]>([]);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<Record<string, { ok: boolean; msg: string }>>({});
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    Promise.all([api.config(), api.rails()])
      .then(([c, r]) => {
        setConfig(c);
        setRails(r.rails);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const testConnection = async (railName: string) => {
    setTesting(railName);
    try {
      const res = await api.rails();
      const rail = res.rails.find((r) => r.name === railName);
      if (rail?.healthy) {
        setTestResult((prev) => ({
          ...prev,
          [railName]: {
            ok: true,
            msg: `Connected${rail.balance != null ? `, balance ${rail.balance} ${rail.currency}` : ""}`,
          },
        }));
      } else {
        setTestResult((prev) => ({
          ...prev,
          [railName]: { ok: false, msg: rail?.error ?? "Connection failed" },
        }));
      }
    } catch {
      setTestResult((prev) => ({
        ...prev,
        [railName]: { ok: false, msg: "Connection failed" },
      }));
    }
    setTesting(null);
  };

  const railConfigs = config?.rails ?? {};

  return (
    <div>
      <LoadingBar loading={loading} />
      <h1 className="text-xl font-medium text-text-primary mb-6">Settings</h1>

      <div className="text-sm text-text-secondary mb-4">Payment Rails</div>

      <div className="space-y-4 mb-8">
        {Object.entries(RAIL_DISPLAY).map(([key, displayName]) => {
          const rc = railConfigs[key];
          const enabled = rc?.enabled ?? false;
          const health = rails.find((r) => r.name === key);
          const result = testResult[key];

          return (
            <div
              key={key}
              className="bg-bg-secondary border border-border rounded p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-base text-text-primary">
                  {displayName}
                </span>
                <span
                  className={`text-sm ${enabled ? "text-accent" : "text-text-tertiary"}`}
                >
                  {enabled ? "Active" : "Inactive"}
                </span>
              </div>

              {enabled ? (
                <div className="space-y-2">
                  {key === "x402" && (
                    <>
                      <ConfigRow
                        label="Private key"
                        value={maskKey(String(rc?.wallet_private_key ?? ""))}
                      />
                      <ConfigRow
                        label="Network"
                        value={String(rc?.network ?? "")}
                      />
                      {health && (
                        <ConfigRow
                          label="Balance"
                          value={
                            health.balance != null
                              ? `${health.balance} ${health.currency}`
                              : "unknown"
                          }
                        />
                      )}
                    </>
                  )}
                  {key === "lightning" && (
                    <ConfigRow
                      label="NWC string"
                      value={
                        rc?.nwc_connection
                          ? maskKey(String(rc.nwc_connection))
                          : "not configured"
                      }
                    />
                  )}
                  {key === "stripe" && (
                    <ConfigRow
                      label="Secret key"
                      value={
                        rc?.secret_key
                          ? maskKey(String(rc.secret_key))
                          : "not configured"
                      }
                    />
                  )}
                  {key === "upi" && (
                    <>
                      <ConfigRow
                        label="API key"
                        value={
                          rc?.api_key
                            ? maskKey(String(rc.api_key))
                            : "not configured"
                        }
                      />
                      <ConfigRow label="Provider" value={String(rc?.provider ?? "razorpay")} />
                    </>
                  )}

                  <div className="pt-2">
                    <button
                      onClick={() => testConnection(key)}
                      disabled={testing === key}
                      className="text-sm text-text-secondary border border-border rounded px-3 py-1 hover:border-border-hover hover:text-text-primary disabled:text-text-disabled"
                    >
                      {testing === key ? "Testing..." : "Test connection"}
                    </button>
                    {result && (
                      <span
                        className={`ml-3 text-sm ${result.ok ? "text-accent" : "text-status-failed"}`}
                      >
                        {result.msg}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-sm text-text-tertiary">
                  Not configured. Set credentials in payrouter.config.json or
                  environment variables.
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="text-sm text-text-secondary mb-4">Server</div>
      <div className="bg-bg-secondary border border-border rounded p-4 mb-8">
        <div className="space-y-2">
          <ConfigRow
            label="MCP endpoint"
            value={`http://localhost:${config?.server.port ?? 3001}/mcp`}
          />
          <ConfigRow
            label="Dashboard"
            value={`http://localhost:${config?.server.dashboard_port ?? 3000}`}
          />
          <ConfigRow
            label="Database"
            value={config?.server.db_path ?? "./payrouter.db"}
          />
        </div>
      </div>

      <div className="border-t border-border pt-6">
        <div className="text-sm text-text-secondary mb-4">Danger</div>
        <div className="bg-bg-secondary border border-border rounded p-4">
          {confirmClear ? (
            <ConfirmInline
              message="Clear all transaction data?"
              onConfirm={() => setConfirmClear(false)}
              onCancel={() => setConfirmClear(false)}
            />
          ) : (
            <button
              onClick={() => setConfirmClear(true)}
              className="text-sm text-status-failed border border-status-failed rounded px-3 py-1 hover:bg-status-failed hover:text-white"
            >
              Clear all transactions
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ConfigRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-text-secondary">{label}</span>
      <span className="text-sm font-mono text-text-primary">{value}</span>
    </div>
  );
}

function maskKey(key: string): string {
  if (key.length <= 8) return "****";
  return `${key.slice(0, 4)}..${key.slice(-4)}`;
}

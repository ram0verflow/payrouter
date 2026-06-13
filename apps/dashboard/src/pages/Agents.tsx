import { useEffect, useState } from "react";
import LoadingBar from "../components/LoadingBar";
import ConfirmInline from "../components/ConfirmInline";
import { api, type Agent } from "../lib/api";
import { relativeTime, formatCurrency, truncateId } from "../lib/format";

export default function Agents() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [revoking, setRevoking] = useState<string | null>(null);

  useEffect(() => {
    api
      .agents()
      .then((res) => setAgents(res.agents))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleRevoke = (id: string) => {
    api
      .revokeAgent(id)
      .then(() => {
        setAgents((prev) =>
          prev.map((a) => (a.id === id ? { ...a, status: "revoked" } : a)),
        );
        setRevoking(null);
      })
      .catch(() => setRevoking(null));
  };

  return (
    <div>
      <LoadingBar loading={loading} />
      <h1 className="text-xl font-medium text-text-primary mb-6">Agents</h1>

      {agents.length === 0 ? (
        <div className="bg-bg-secondary border border-border rounded p-8 text-center">
          <span className="text-sm text-text-secondary">
            {loading ? "Loading..." : "No agents connected."}
          </span>
        </div>
      ) : (
        <div className="bg-bg-secondary border border-border rounded overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <Th>Agent</Th>
                <Th>Type</Th>
                <Th>Last seen</Th>
                <Th>Status</Th>
                <Th align="right">Spent</Th>
                <Th align="right" />
              </tr>
            </thead>
            <tbody>
              {agents.map((agent) => (
                <tr
                  key={agent.id}
                  className="border-b border-border last:border-0 hover:bg-bg-tertiary"
                >
                  <td
                    className="px-4 py-2 text-sm font-mono text-text-primary"
                    title={agent.id}
                  >
                    {agent.name ?? truncateId(agent.id)}
                  </td>
                  <td className="px-4 py-2 text-sm text-text-secondary">
                    {agent.type ?? "unknown"}
                  </td>
                  <td className="px-4 py-2 text-sm font-mono text-text-tertiary">
                    {agent.last_seen ? relativeTime(agent.last_seen) : "-"}
                  </td>
                  <td className="px-4 py-2 text-sm">
                    <span
                      className={
                        agent.status === "active"
                          ? "text-accent"
                          : "text-status-failed"
                      }
                    >
                      {agent.status}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-sm font-mono text-text-primary text-right">
                    {formatCurrency(agent.total_spent)}
                  </td>
                  <td className="px-4 py-2 text-sm text-right">
                    {agent.status === "active" && (
                      <>
                        {revoking === agent.id ? (
                          <ConfirmInline
                            message="Revoke?"
                            onConfirm={() => handleRevoke(agent.id)}
                            onCancel={() => setRevoking(null)}
                          />
                        ) : (
                          <button
                            onClick={() => setRevoking(agent.id)}
                            className="text-status-failed hover:underline"
                          >
                            Revoke
                          </button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Th({
  children,
  align,
}: {
  children?: React.ReactNode;
  align?: "right";
}) {
  return (
    <th
      className={`px-4 py-2 text-xs text-text-tertiary uppercase tracking-wider font-medium ${
        align === "right" ? "text-right" : "text-left"
      }`}
    >
      {children}
    </th>
  );
}

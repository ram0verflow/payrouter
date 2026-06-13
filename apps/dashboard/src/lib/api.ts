const BASE = "/api/v1";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API ${res.status}: ${res.statusText}`);
  return res.json();
}

async function post<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${res.statusText}`);
  return res.json();
}

async function del<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`API ${res.status}: ${res.statusText}`);
  return res.json();
}

export interface StatusResponse {
  status: string;
  version: string;
  rails: Array<{ name: string; displayName: string }>;
  uptime: number;
}

export interface Transaction {
  id: string;
  agent_id: string;
  merchant: string;
  amount: number;
  currency: string;
  rail: string;
  category: string | null;
  description: string | null;
  status: string;
  tx_reference: string | null;
  receipt_data: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface BudgetResponse {
  daily_spent: number;
  monthly_spent: number;
  mandates: Record<
    string,
    {
      daily_limit?: number;
      per_transaction_limit?: number;
      monthly_limit?: number;
      allowed_categories: string[];
      blocked_categories: string[];
      allowed_merchants: string[];
      blocked_merchants: string[];
      allowed_rails: string[];
    }
  >;
}

export interface RailHealth {
  name: string;
  displayName: string;
  healthy: boolean;
  balance?: number;
  currency?: string;
  error?: string;
}

export interface Agent {
  id: string;
  name: string | null;
  type: string | null;
  first_seen: string;
  last_seen: string | null;
  status: string;
  total_spent: number;
  tx_count: number;
}

export interface ConfigResponse {
  server: { port: number; dashboard_port: number; db_path: string };
  rails: Record<string, { enabled: boolean; [k: string]: unknown }>;
  mandates: BudgetResponse["mandates"];
}

export const api = {
  status: () => get<StatusResponse>("/status"),
  config: () => get<ConfigResponse>("/config"),
  transactions: (params?: { limit?: number; rail?: string; since?: string }) => {
    const q = new URLSearchParams();
    if (params?.limit) q.set("limit", String(params.limit));
    if (params?.rail) q.set("rail", params.rail);
    if (params?.since) q.set("since", params.since);
    const qs = q.toString();
    return get<{ transactions: Transaction[]; count: number }>(
      `/transactions${qs ? `?${qs}` : ""}`,
    );
  },
  transaction: (id: string) => get<Transaction>(`/transactions/${id}`),
  budget: () => get<BudgetResponse>("/budget"),
  rails: () => get<{ rails: RailHealth[] }>("/rails"),
  agents: () => get<{ agents: Agent[] }>("/agents"),
  revokeAgent: (id: string) => post<{ revoked: boolean }>(`/agents/${id}/revoke`),
};

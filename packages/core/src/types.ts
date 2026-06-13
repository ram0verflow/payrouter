import { z } from "zod";

export const RailName = z.enum(["x402", "lightning", "stripe", "upi"]);
export type RailName = z.infer<typeof RailName>;

export const PaymentRequestSchema = z.object({
  merchant: z.string(),
  amount: z.number().positive(),
  currency: z.string().default("USD"),
  category: z.string().optional(),
  description: z.string().optional(),
  preferred_rail: z.enum(["x402", "lightning", "stripe", "upi", "auto"]).default("auto"),
  agent_id: z.string().default("default"),
});
export type PaymentRequest = z.infer<typeof PaymentRequestSchema>;

export const NormalizedReceiptSchema = z.object({
  id: z.string(),
  rail: RailName,
  status: z.enum(["completed", "pending", "failed"]),
  merchant: z.string(),
  amount: z.number(),
  currency: z.string(),
  fee: z.number(),
  fee_currency: z.string(),
  tx_reference: z.string(),
  timestamp: z.string(),
  metadata: z.record(z.unknown()).default({}),
});
export type NormalizedReceipt = z.infer<typeof NormalizedReceiptSchema>;

export interface PaymentResult {
  success: boolean;
  receipt_id: string;
  rail_used: RailName;
  amount_paid: number;
  currency: string;
  remaining_budget: number;
  tx_hash_or_id: string;
  error?: string;
}

export interface BudgetSummary {
  total_budget: number;
  total_spent: number;
  remaining: number;
  by_rail: Record<string, { spent: number; remaining: number }>;
  by_category: Record<string, { spent: number; limit: number }>;
}

export interface RailCapability {
  rail: RailName;
  price?: number;
  currency?: string;
  metadata?: Record<string, unknown>;
}

export interface HealthCheckResult {
  healthy: boolean;
  balance?: number;
  currency?: string;
  error?: string;
}

export interface PaymentAdapter {
  readonly name: RailName;
  readonly displayName: string;
  healthCheck(): Promise<HealthCheckResult>;
  canPay(merchant: string): Promise<boolean>;
  pay(request: PaymentRequest): Promise<NormalizedReceipt>;
  getBalance(): Promise<{ amount: number; currency: string }>;
}

export class PayRouterError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "PayRouterError";
  }
}

export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: PayRouterError };

export function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

export function err<T>(
  message: string,
  code: string,
  details?: Record<string, unknown>,
): Result<T> {
  return { ok: false, error: new PayRouterError(message, code, details) };
}

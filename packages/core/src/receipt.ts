import { randomUUID } from "node:crypto";
import type { NormalizedReceipt, RailName } from "./types.js";

export function createReceipt(
  rail: RailName,
  merchant: string,
  amount: number,
  currency: string,
  txReference: string,
  opts?: {
    fee?: number;
    feeCurrency?: string;
    status?: NormalizedReceipt["status"];
    metadata?: Record<string, unknown>;
  },
): NormalizedReceipt {
  return {
    id: randomUUID(),
    rail,
    status: opts?.status ?? "completed",
    merchant,
    amount,
    currency,
    fee: opts?.fee ?? 0,
    fee_currency: opts?.feeCurrency ?? currency,
    tx_reference: txReference,
    timestamp: new Date().toISOString(),
    metadata: opts?.metadata ?? {},
  };
}

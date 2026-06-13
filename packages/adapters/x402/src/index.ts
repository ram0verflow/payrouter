import {
  type PaymentAdapter,
  type PaymentRequest,
  type NormalizedReceipt,
  type HealthCheckResult,
  createReceipt,
} from "@payrouter/core";
import { createClient, type X402Config } from "./client.js";

export type { X402Config };

export class X402Adapter implements PaymentAdapter {
  readonly name = "x402" as const;
  readonly displayName = "x402 (Stablecoins)";
  private config: X402Config;
  private wrappedFetch: typeof globalThis.fetch | null = null;

  constructor(config: X402Config) {
    this.config = config;
  }

  private async getFetch(): Promise<typeof globalThis.fetch> {
    if (!this.wrappedFetch) {
      this.wrappedFetch = await createClient(this.config);
    }
    return this.wrappedFetch;
  }

  async healthCheck(): Promise<HealthCheckResult> {
    try {
      await this.getFetch();
      return { healthy: true };
    } catch (e) {
      return {
        healthy: false,
        error: e instanceof Error ? e.message : String(e),
      };
    }
  }

  async canPay(merchant: string): Promise<boolean> {
    if (!merchant.startsWith("http")) return false;
    try {
      const res = await globalThis.fetch(merchant, { method: "HEAD" });
      if (res.status === 402) return true;
      const paymentHeader = res.headers.get("x-payment") ?? res.headers.get("payment-required");
      if (paymentHeader) return true;
      return false;
    } catch {
      return false;
    }
  }

  async pay(request: PaymentRequest): Promise<NormalizedReceipt> {
    const payFetch = await this.getFetch();
    const res = await payFetch(request.merchant, { method: "GET" });

    if (!res.ok) {
      throw new Error(`x402 payment failed: HTTP ${res.status} ${res.statusText}`);
    }

    const settleHeader = res.headers.get("x-payment-response") ?? "";
    let txReference = "x402-" + Date.now().toString(36);
    try {
      const settle = JSON.parse(settleHeader);
      if (settle.txHash) txReference = settle.txHash;
    } catch {
      // no settle header parsed
    }

    return createReceipt("x402", request.merchant, request.amount, request.currency, txReference, {
      status: "completed",
      metadata: {
        network: this.config.network,
        response_status: res.status,
      },
    });
  }

  async getBalance(): Promise<{ amount: number; currency: string }> {
    return { amount: -1, currency: "USDC" };
  }
}

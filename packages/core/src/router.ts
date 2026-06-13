import type {
  PaymentAdapter,
  PaymentRequest,
  NormalizedReceipt,
  RailCapability,
  RailName,
  Result,
} from "./types.js";
import { ok, err } from "./types.js";
import type { MandateEngine } from "./mandate-engine.js";

const RAIL_PRIORITY: RailName[] = ["x402", "lightning", "stripe", "upi"];
const MAX_RETRIES = 3;

export class PaymentRouter {
  private adapters: Map<RailName, PaymentAdapter> = new Map();
  private mandateEngine: MandateEngine;

  constructor(mandateEngine: MandateEngine) {
    this.mandateEngine = mandateEngine;
  }

  registerAdapter(adapter: PaymentAdapter): void {
    this.adapters.set(adapter.name, adapter);
  }

  getAdapter(rail: RailName): PaymentAdapter | undefined {
    return this.adapters.get(rail);
  }

  listAdapters(): PaymentAdapter[] {
    return Array.from(this.adapters.values());
  }

  async discover(merchantUrl: string): Promise<RailCapability[]> {
    const capabilities: RailCapability[] = [];
    const checks = Array.from(this.adapters.entries()).map(
      async ([rail, adapter]) => {
        try {
          const canPay = await adapter.canPay(merchantUrl);
          if (canPay) {
            capabilities.push({ rail });
          }
        } catch {
          // adapter check failed, skip
        }
      },
    );
    await Promise.all(checks);
    return capabilities;
  }

  async route(
    request: PaymentRequest,
    available: RailCapability[],
  ): Promise<Result<RailName>> {
    if (request.preferred_rail !== "auto") {
      const preferred = request.preferred_rail as RailName;
      if (
        available.some((c) => c.rail === preferred) &&
        this.adapters.has(preferred)
      ) {
        return ok(preferred);
      }
      return err(
        `Preferred rail "${preferred}" is not available for this merchant`,
        "RAIL_UNAVAILABLE",
      );
    }

    for (const rail of RAIL_PRIORITY) {
      if (available.some((c) => c.rail === rail) && this.adapters.has(rail)) {
        return ok(rail);
      }
    }

    if (this.adapters.size > 0) {
      const firstAdapter = Array.from(this.adapters.keys())[0]!;
      return ok(firstAdapter);
    }

    return err("No payment rail available", "NO_RAIL");
  }

  async execute(
    rail: RailName,
    request: PaymentRequest,
  ): Promise<Result<NormalizedReceipt>> {
    const adapter = this.adapters.get(rail);
    if (!adapter) {
      return err(`Adapter for rail "${rail}" not registered`, "NO_ADAPTER");
    }

    try {
      const receipt = await adapter.pay(request);
      return ok(receipt);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      return err(`Payment failed on ${rail}: ${message}`, "PAYMENT_FAILED");
    }
  }

  async pay(request: PaymentRequest): Promise<Result<NormalizedReceipt>> {
    const mandateCheck = this.mandateEngine.check(request, request.agent_id);
    if (!mandateCheck.ok) return mandateCheck as Result<NormalizedReceipt>;
    if (!mandateCheck.value.allowed) {
      return err(
        mandateCheck.value.reason ?? "Payment denied by mandate",
        "MANDATE_DENIED",
        { mandate: mandateCheck.value.applicable_mandate },
      );
    }

    const available = await this.discover(request.merchant);
    if (available.length === 0) {
      const allRails = Array.from(this.adapters.keys());
      available.push(...allRails.map((rail) => ({ rail })));
    }

    const routeResult = await this.route(request, available);
    if (!routeResult.ok) return routeResult as Result<NormalizedReceipt>;

    const triedRails: RailName[] = [];
    let lastError: string | undefined;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      const rail =
        attempt === 0
          ? routeResult.value
          : this.nextFallback(available, triedRails);

      if (!rail) break;
      triedRails.push(rail);

      const result = await this.execute(rail, request);
      if (result.ok) {
        this.mandateEngine.record(
          request.agent_id,
          request.amount,
          rail,
          request.category ?? "uncategorized",
        );
        return result;
      }

      lastError = result.error.message;
    }

    return err(
      lastError ?? "All payment rails failed",
      "ALL_RAILS_FAILED",
      { tried: triedRails },
    );
  }

  private nextFallback(
    available: RailCapability[],
    tried: RailName[],
  ): RailName | undefined {
    for (const rail of RAIL_PRIORITY) {
      if (
        !tried.includes(rail) &&
        available.some((c) => c.rail === rail) &&
        this.adapters.has(rail)
      ) {
        return rail;
      }
    }
    return undefined;
  }
}

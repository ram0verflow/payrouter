import type { MandateConfig } from "./config.js";
import type { PaymentRequest, Result } from "./types.js";
import { ok } from "./types.js";

export interface MandateCheck {
  allowed: boolean;
  reason?: string;
  remaining_budget: number;
  applicable_mandate: string;
}

export interface SpendRecord {
  agent_id: string;
  date: string;
  rail: string;
  category: string;
  total_spent: number;
  tx_count: number;
}

export interface SpendStore {
  getDailySpend(agentId: string, date: string): number;
  getMonthlySpend(agentId: string, yearMonth: string): number;
  getCategorySpend(agentId: string, category: string, date: string): number;
  recordSpend(
    agentId: string,
    amount: number,
    rail: string,
    category: string,
  ): void;
}

function matchesPattern(value: string, patterns: string[]): boolean {
  if (patterns.includes("*")) return true;
  return patterns.some(
    (p) => p.toLowerCase() === value.toLowerCase(),
  );
}

export class MandateEngine {
  private mandates: Map<string, MandateConfig>;
  private store: SpendStore;

  constructor(mandates: Record<string, MandateConfig>, store: SpendStore) {
    this.mandates = new Map(Object.entries(mandates));
    this.store = store;
  }

  updateMandates(mandates: Record<string, MandateConfig>): void {
    this.mandates = new Map(Object.entries(mandates));
  }

  check(request: PaymentRequest, agentId: string): Result<MandateCheck> {
    const applicable = this.findApplicableMandates(agentId);
    if (applicable.length === 0) {
      return ok({
        allowed: false,
        reason: "No mandate matches this agent — deny by default",
        remaining_budget: 0,
        applicable_mandate: "none",
      });
    }

    const today = new Date().toISOString().slice(0, 10);
    const yearMonth = today.slice(0, 7);
    const category = request.category ?? "uncategorized";

    for (const [name, mandate] of applicable) {
      if (
        mandate.blocked_categories.length > 0 &&
        matchesPattern(category, mandate.blocked_categories)
      ) {
        return ok({
          allowed: false,
          reason: `Category "${category}" is blocked by mandate "${name}"`,
          remaining_budget: 0,
          applicable_mandate: name,
        });
      }

      if (
        !mandate.allowed_categories.includes("*") &&
        !matchesPattern(category, mandate.allowed_categories)
      ) {
        return ok({
          allowed: false,
          reason: `Category "${category}" not allowed by mandate "${name}"`,
          remaining_budget: 0,
          applicable_mandate: name,
        });
      }

      if (
        mandate.blocked_merchants.length > 0 &&
        matchesPattern(request.merchant, mandate.blocked_merchants)
      ) {
        return ok({
          allowed: false,
          reason: `Merchant "${request.merchant}" is blocked by mandate "${name}"`,
          remaining_budget: 0,
          applicable_mandate: name,
        });
      }

      if (
        !mandate.allowed_merchants.includes("*") &&
        !matchesPattern(request.merchant, mandate.allowed_merchants)
      ) {
        return ok({
          allowed: false,
          reason: `Merchant "${request.merchant}" not allowed by mandate "${name}"`,
          remaining_budget: 0,
          applicable_mandate: name,
        });
      }

      if (
        request.preferred_rail !== "auto" &&
        !mandate.allowed_rails.includes("*") &&
        !matchesPattern(request.preferred_rail, mandate.allowed_rails)
      ) {
        return ok({
          allowed: false,
          reason: `Rail "${request.preferred_rail}" not allowed by mandate "${name}"`,
          remaining_budget: 0,
          applicable_mandate: name,
        });
      }

      if (
        mandate.per_transaction_limit != null &&
        request.amount > mandate.per_transaction_limit
      ) {
        return ok({
          allowed: false,
          reason: `Amount $${request.amount} exceeds per-transaction limit of $${mandate.per_transaction_limit} (mandate "${name}")`,
          remaining_budget: mandate.per_transaction_limit,
          applicable_mandate: name,
        });
      }

      if (mandate.daily_limit != null) {
        const dailySpend = this.store.getDailySpend(agentId, today);
        const remaining = mandate.daily_limit - dailySpend;
        if (request.amount > remaining) {
          return ok({
            allowed: false,
            reason: `Amount $${request.amount} would exceed daily limit of $${mandate.daily_limit} (spent: $${dailySpend}, remaining: $${remaining}) — mandate "${name}"`,
            remaining_budget: remaining,
            applicable_mandate: name,
          });
        }
      }

      if (mandate.monthly_limit != null) {
        const monthlySpend = this.store.getMonthlySpend(agentId, yearMonth);
        const remaining = mandate.monthly_limit - monthlySpend;
        if (request.amount > remaining) {
          return ok({
            allowed: false,
            reason: `Amount $${request.amount} would exceed monthly limit of $${mandate.monthly_limit} (spent: $${monthlySpend}, remaining: $${remaining}) — mandate "${name}"`,
            remaining_budget: remaining,
            applicable_mandate: name,
          });
        }
      }
    }

    const mostRestrictive = this.getMostRestrictiveBudget(agentId, today);
    return ok({
      allowed: true,
      remaining_budget: mostRestrictive,
      applicable_mandate: applicable[0]![0],
    });
  }

  record(
    agentId: string,
    amount: number,
    rail: string,
    category: string,
  ): void {
    this.store.recordSpend(agentId, amount, rail, category);
  }

  getSpendSummary(
    agentId: string,
  ): { daily: number; monthly: number; dailyLimit: number; monthlyLimit: number } {
    const today = new Date().toISOString().slice(0, 10);
    const yearMonth = today.slice(0, 7);
    const daily = this.store.getDailySpend(agentId, today);
    const monthly = this.store.getMonthlySpend(agentId, yearMonth);

    let dailyLimit = Infinity;
    let monthlyLimit = Infinity;
    for (const mandate of this.mandates.values()) {
      if (mandate.daily_limit != null && mandate.daily_limit < dailyLimit) {
        dailyLimit = mandate.daily_limit;
      }
      if (mandate.monthly_limit != null && mandate.monthly_limit < monthlyLimit) {
        monthlyLimit = mandate.monthly_limit;
      }
    }

    return { daily, monthly, dailyLimit, monthlyLimit };
  }

  private findApplicableMandates(
    _agentId: string,
  ): Array<[string, MandateConfig]> {
    return Array.from(this.mandates.entries());
  }

  private getMostRestrictiveBudget(agentId: string, today: string): number {
    let minRemaining = Infinity;
    const yearMonth = today.slice(0, 7);

    for (const mandate of this.mandates.values()) {
      if (mandate.daily_limit != null) {
        const spent = this.store.getDailySpend(agentId, today);
        const remaining = mandate.daily_limit - spent;
        if (remaining < minRemaining) minRemaining = remaining;
      }
      if (mandate.monthly_limit != null) {
        const spent = this.store.getMonthlySpend(agentId, yearMonth);
        const remaining = mandate.monthly_limit - spent;
        if (remaining < minRemaining) minRemaining = remaining;
      }
    }

    return minRemaining === Infinity ? -1 : minRemaining;
  }
}

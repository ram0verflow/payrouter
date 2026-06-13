import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { Router } from "express";
import type { PaymentRouter, PayRouterConfig } from "@payrouter/core";
import { getDb, listTransactions } from "./db.js";

export function createApiRouter(
  router: PaymentRouter,
  config: PayRouterConfig,
): Router {
  const api = Router();

  api.get("/status", (_req, res) => {
    const adapters = router.listAdapters().map((a) => ({
      name: a.name,
      displayName: a.displayName,
    }));
    res.json({
      status: "ok",
      version: "0.1.0",
      rails: adapters,
      uptime: process.uptime(),
    });
  });

  api.get("/config", (_req, res) => {
    const redacted = {
      server: config.server,
      rails: {
        x402: { enabled: config.rails.x402.enabled, network: config.rails.x402.network },
        lightning: { enabled: config.rails.lightning.enabled },
        stripe: { enabled: config.rails.stripe.enabled },
        upi: { enabled: config.rails.upi.enabled, provider: config.rails.upi.provider },
      },
      mandates: config.mandates,
    };
    res.json(redacted);
  });

  api.get("/transactions", (req, res) => {
    const limit = parseInt((req.query["limit"] as string) ?? "50", 10);
    const rail = (req.query["rail"] as string) ?? "all";
    const since = req.query["since"] as string | undefined;
    const txs = listTransactions({ limit, rail, since });
    res.json({ transactions: txs, count: txs.length });
  });

  api.get("/transactions/:id", (req, res) => {
    const tx = getDb()
      .prepare("SELECT * FROM transactions WHERE id = ?")
      .get(req.params["id"]);
    if (!tx) {
      res.status(404).json({ error: "Transaction not found" });
      return;
    }
    res.json(tx);
  });

  api.get("/budget", (_req, res) => {
    const db = getDb();
    const today = new Date().toISOString().slice(0, 10);
    const yearMonth = today.slice(0, 7);

    const daily = db
      .prepare(
        `SELECT COALESCE(SUM(total_spent), 0) as total FROM spend_tracking WHERE date = ?`,
      )
      .get(today) as { total: number };

    const monthly = db
      .prepare(
        `SELECT COALESCE(SUM(total_spent), 0) as total FROM spend_tracking WHERE date LIKE ?`,
      )
      .get(`${yearMonth}%`) as { total: number };

    res.json({
      daily_spent: daily.total,
      monthly_spent: monthly.total,
      mandates: config.mandates,
    });
  });

  api.get("/rails", async (_req, res) => {
    const adapters = router.listAdapters();
    const rails = await Promise.all(
      adapters.map(async (a) => {
        const health = await a.healthCheck();
        return {
          name: a.name,
          displayName: a.displayName,
          ...health,
        };
      }),
    );
    res.json({ rails });
  });

  api.get("/agents", (_req, res) => {
    const agents = getDb()
      .prepare("SELECT * FROM agents ORDER BY last_seen DESC")
      .all();
    res.json({ agents });
  });

  api.get("/setup-status", (_req, res) => {
    const hasAnyRail =
      config.rails.x402.enabled ||
      config.rails.lightning.enabled ||
      config.rails.stripe.enabled ||
      config.rails.upi.enabled;
    res.json({
      configured: hasAnyRail,
      rails: {
        x402: config.rails.x402.enabled,
        lightning: config.rails.lightning.enabled,
        stripe: config.rails.stripe.enabled,
        upi: config.rails.upi.enabled,
      },
    });
  });

  api.post("/setup", (req, res) => {
    const body = req.body as Record<string, unknown>;
    const configPath = resolve(process.cwd(), "payrouter.config.json");
    try {
      const newConfig = {
        server: config.server,
        rails: body.rails ?? config.rails,
        mandates: body.mandates ?? config.mandates,
      };
      writeFileSync(configPath, JSON.stringify(newConfig, null, 2));
      res.json({ saved: true, path: configPath, restart_required: true });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      res.status(500).json({ saved: false, error: msg });
    }
  });

  return api;
}

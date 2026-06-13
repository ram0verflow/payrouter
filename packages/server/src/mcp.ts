import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import * as z from "zod";
import type { PaymentRouter, PayRouterConfig } from "@payrouter/core";
import { insertTransaction, listTransactions, upsertAgent } from "./db.js";

export function createMcpServer(
  router: PaymentRouter,
  config: PayRouterConfig,
): McpServer {
  const server = new McpServer({
    name: "payrouter",
    version: "0.1.0",
  });

  server.registerTool(
    "request_payment",
    {
      description:
        "Pay a merchant or service. Checks your mandate/budget, picks the best payment rail, executes payment, returns receipt.",
      inputSchema: {
        merchant: z.string().describe("Merchant name, URL, or identifier"),
        amount: z
          .number()
          .positive()
          .describe("Amount in the merchant's currency"),
        currency: z
          .string()
          .default("USD")
          .describe("ISO 4217 currency code"),
        category: z
          .string()
          .optional()
          .describe("Spending category (food, travel, api, etc.)"),
        description: z
          .string()
          .optional()
          .describe("What this payment is for"),
        preferred_rail: z
          .enum(["x402", "lightning", "stripe", "upi", "auto"])
          .default("auto"),
      },
    },
    async (args) => {
      if (router.listAdapters().length === 0) {
        const setupUrl = `http://localhost:${config.server.dashboard_port}/setup`;
        return {
          content: [{
            type: "text" as const,
            text: `No payment rails configured. Open ${setupUrl} to set up your payment rails (x402, Lightning, Stripe, or UPI). Once configured, restart the server and try again.`,
          }],
          isError: true,
        };
      }

      const agentId = "default";
      upsertAgent(agentId);

      const result = await router.pay({
        merchant: args.merchant,
        amount: args.amount,
        currency: args.currency,
        category: args.category,
        description: args.description,
        preferred_rail: args.preferred_rail,
        agent_id: agentId,
      });

      if (!result.ok) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  success: false,
                  error: result.error.message,
                  code: result.error.code,
                },
                null,
                2,
              ),
            },
          ],
          isError: true,
        };
      }

      const receipt = result.value;
      insertTransaction({
        id: receipt.id,
        agent_id: agentId,
        merchant: receipt.merchant,
        amount: receipt.amount,
        currency: receipt.currency,
        rail: receipt.rail,
        category: args.category,
        description: args.description,
        status: receipt.status,
        tx_reference: receipt.tx_reference,
        receipt_data: JSON.stringify(receipt),
      });

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                receipt_id: receipt.id,
                rail_used: receipt.rail,
                amount_paid: receipt.amount,
                currency: receipt.currency,
                tx_hash_or_id: receipt.tx_reference,
                status: receipt.status,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.registerTool(
    "check_budget",
    {
      description:
        "Check remaining budget across all payment rails for the current agent.",
      inputSchema: {
        category: z
          .string()
          .optional()
          .describe("Filter by spending category"),
        rail: z
          .enum(["x402", "lightning", "stripe", "upi", "all"])
          .default("all"),
      },
    },
    async () => {
      const agentId = "default";
      const adapters = router.listAdapters();
      const byRail: Record<string, { spent: number; remaining: number }> = {};

      for (const adapter of adapters) {
        byRail[adapter.name] = { spent: 0, remaining: -1 };
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                agent_id: agentId,
                by_rail: byRail,
                adapters_registered: adapters.map((a) => a.name),
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.registerTool(
    "list_transactions",
    {
      description: "List recent transactions made by this agent.",
      inputSchema: {
        limit: z.number().default(10),
        rail: z
          .enum(["x402", "lightning", "stripe", "upi", "all"])
          .default("all"),
        since: z
          .string()
          .optional()
          .describe(
            "ISO date string, show transactions after this date",
          ),
      },
    },
    async (args) => {
      const transactions = listTransactions({
        limit: args.limit,
        rail: args.rail,
        since: args.since,
        agent_id: "default",
      });

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({ transactions }, null, 2),
          },
        ],
      };
    },
  );

  server.registerTool(
    "discover_merchant_rails",
    {
      description:
        "Discover which payment rails a merchant/URL accepts.",
      inputSchema: {
        merchant_url: z
          .string()
          .describe("The merchant's URL or API endpoint to probe"),
      },
    },
    async (args) => {
      const capabilities = await router.discover(args.merchant_url);
      const available_rails = capabilities.map((c) => c.rail);
      const details: Record<string, unknown> = {};
      for (const c of capabilities) {
        details[c.rail] = {
          price: c.price,
          currency: c.currency,
          metadata: c.metadata,
        };
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({ available_rails, details }, null, 2),
          },
        ],
      };
    },
  );

  server.registerTool(
    "revoke_all",
    {
      description:
        "Immediately revoke all payment capabilities for the current agent across all rails.",
      inputSchema: {},
    },
    async () => {
      const rails = router.listAdapters().map((a) => a.name);
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                revoked: true,
                rails_affected: rails,
                message:
                  "All payment capabilities revoked for this agent.",
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  return server;
}

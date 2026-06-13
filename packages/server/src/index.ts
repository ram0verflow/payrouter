#!/usr/bin/env node

import { randomUUID } from "node:crypto";
import { exec } from "node:child_process";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import cors from "cors";
import {
  MandateEngine,
  PaymentRouter,
  type PayRouterConfig,
} from "@payrouter/core";
import { X402Adapter } from "@payrouter/adapter-x402";
import { loadConfig } from "./config-loader.js";
import { initDb, createSqliteSpendStore } from "./db.js";
import { createMcpServer } from "./mcp.js";
import { createApiRouter } from "./api.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

function buildEngine(config: PayRouterConfig) {
  const spendStore = createSqliteSpendStore();
  const mandateEngine = new MandateEngine(config.mandates, spendStore);
  const router = new PaymentRouter(mandateEngine);

  if (config.rails.x402.enabled && config.rails.x402.wallet_private_key) {
    router.registerAdapter(
      new X402Adapter({
        wallet_private_key: config.rails.x402.wallet_private_key,
        network: config.rails.x402.network,
        facilitator_url: config.rails.x402.facilitator_url,
      }),
    );
    console.log(`  [x402] registered (network: ${config.rails.x402.network})`);
  }

  // Future: register lightning, stripe, upi adapters here

  return { mandateEngine, router };
}

async function main() {
  console.log("PayRouter v0.1.0");
  console.log("=================");

  const config = loadConfig();
  console.log(`Database: ${config.server.db_path}`);
  initDb(config.server.db_path);

  const { router } = buildEngine(config);
  const mcpServer = createMcpServer(router, config);

  const app = createMcpExpressApp();
  app.use(cors());

  // REST API
  const apiRouter = createApiRouter(router, config);
  app.use("/api/v1", apiRouter);

  // MCP Streamable HTTP endpoint
  const transports: Record<string, StreamableHTTPServerTransport> = {};

  app.post("/mcp", async (req, res) => {
    const sessionId = req.headers["mcp-session-id"] as string | undefined;

    try {
      if (sessionId && transports[sessionId]) {
        await transports[sessionId]!.handleRequest(req, res, req.body);
        return;
      }

      if (!sessionId && isInitializeRequest(req.body)) {
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => randomUUID(),
          onsessioninitialized: (sid: string) => {
            transports[sid] = transport;
          },
        });
        transport.onclose = () => {
          const sid = transport.sessionId;
          if (sid && transports[sid]) delete transports[sid];
        };

        await mcpServer.connect(transport);
        await transport.handleRequest(req, res, req.body);
        return;
      }

      res.status(400).json({
        jsonrpc: "2.0",
        error: { code: -32000, message: "Bad Request: No valid session ID" },
        id: null,
      });
    } catch (error) {
      console.error("MCP error:", error);
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: "2.0",
          error: { code: -32603, message: "Internal server error" },
          id: null,
        });
      }
    }
  });

  app.get("/mcp", async (req, res) => {
    const sessionId = req.headers["mcp-session-id"] as string | undefined;
    if (!sessionId || !transports[sessionId]) {
      res.status(400).send("Invalid or missing session ID");
      return;
    }
    await transports[sessionId]!.handleRequest(req, res);
  });

  app.delete("/mcp", async (req, res) => {
    const sessionId = req.headers["mcp-session-id"] as string | undefined;
    if (sessionId && transports[sessionId]) {
      await transports[sessionId]!.close();
      delete transports[sessionId];
    }
    res.status(200).end();
  });

  // Health endpoint
  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  const port = config.server.port;
  const dashPort = config.server.dashboard_port;
  const hasAnyRail =
    config.rails.x402.enabled ||
    config.rails.lightning.enabled ||
    config.rails.stripe.enabled ||
    config.rails.upi.enabled;

  app.listen(port, "127.0.0.1", () => {
    console.log(`\nMCP endpoint:  http://localhost:${port}/mcp`);
    console.log(`REST API:      http://localhost:${port}/api/v1/status`);
    console.log(`Health:        http://localhost:${port}/health`);

    if (!hasAnyRail) {
      const setupUrl = `http://localhost:${dashPort}/setup`;
      console.log(`\n  No payment rails configured.`);
      console.log(`  Open ${setupUrl} to get started.\n`);
      openBrowser(setupUrl);
    } else {
      console.log("\nReady for agent connections.");
    }
  });
}

function openBrowser(url: string) {
  const cmd =
    process.platform === "darwin"
      ? `open "${url}"`
      : process.platform === "win32"
        ? `start "${url}"`
        : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});

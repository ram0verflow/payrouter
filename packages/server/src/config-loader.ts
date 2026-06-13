import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { PayRouterConfigSchema, type PayRouterConfig } from "@payrouter/core";

const CONFIG_FILENAMES = [
  "payrouter.config.json",
  ".payrouter.json",
];

export function loadConfig(configPath?: string): PayRouterConfig {
  if (configPath && existsSync(configPath)) {
    const raw = JSON.parse(readFileSync(configPath, "utf-8"));
    return PayRouterConfigSchema.parse(raw);
  }

  for (const name of CONFIG_FILENAMES) {
    const fullPath = resolve(process.cwd(), name);
    if (existsSync(fullPath)) {
      const raw = JSON.parse(readFileSync(fullPath, "utf-8"));
      return PayRouterConfigSchema.parse(raw);
    }
  }

  return PayRouterConfigSchema.parse(buildConfigFromEnv());
}

function buildConfigFromEnv(): Record<string, unknown> {
  return {
    server: {
      port: parseInt(process.env["PORT"] ?? "3001", 10),
      dashboard_port: parseInt(process.env["DASHBOARD_PORT"] ?? "3000", 10),
      db_path: process.env["DB_PATH"] ?? "./payrouter.db",
    },
    rails: {
      x402: {
        enabled: !!process.env["X402_WALLET_PRIVATE_KEY"],
        wallet_private_key: process.env["X402_WALLET_PRIVATE_KEY"],
        network: process.env["X402_NETWORK"] ?? "base-sepolia",
        facilitator_url: process.env["X402_FACILITATOR_URL"],
      },
      lightning: {
        enabled: !!process.env["NWC_CONNECTION"],
        nwc_connection: process.env["NWC_CONNECTION"],
      },
      stripe: {
        enabled: !!process.env["STRIPE_SECRET_KEY"],
        secret_key: process.env["STRIPE_SECRET_KEY"],
      },
      upi: {
        enabled: !!process.env["RAZORPAY_KEY_ID"],
        provider: "razorpay",
        api_key: process.env["RAZORPAY_KEY_ID"],
        api_secret: process.env["RAZORPAY_KEY_SECRET"],
      },
    },
  };
}

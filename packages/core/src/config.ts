import { z } from "zod";

export const RailConfigSchema = z.object({
  x402: z
    .object({
      enabled: z.boolean().default(false),
      wallet_private_key: z.string().optional(),
      network: z.string().default("base-sepolia"),
      facilitator_url: z.string().default("https://x402.org/facilitator"),
    })
    .default({}),
  lightning: z
    .object({
      enabled: z.boolean().default(false),
      nwc_connection: z.string().optional(),
      lnd_rest_url: z.string().optional(),
      lnd_macaroon: z.string().optional(),
    })
    .default({}),
  stripe: z
    .object({
      enabled: z.boolean().default(false),
      secret_key: z.string().optional(),
    })
    .default({}),
  upi: z
    .object({
      enabled: z.boolean().default(false),
      provider: z.enum(["razorpay", "cashfree", "payu"]).default("razorpay"),
      api_key: z.string().optional(),
      api_secret: z.string().optional(),
    })
    .default({}),
});

export const MandateConfigSchema = z.object({
  daily_limit: z.number().optional(),
  per_transaction_limit: z.number().optional(),
  monthly_limit: z.number().optional(),
  allowed_categories: z.array(z.string()).default(["*"]),
  blocked_categories: z.array(z.string()).default([]),
  allowed_merchants: z.array(z.string()).default(["*"]),
  blocked_merchants: z.array(z.string()).default([]),
  allowed_rails: z.array(z.string()).default(["*"]),
});

export const ServerConfigSchema = z.object({
  port: z.number().default(3001),
  dashboard_port: z.number().default(3000),
  db_path: z.string().default("./payrouter.db"),
});

export const PayRouterConfigSchema = z.object({
  server: ServerConfigSchema.default({}),
  rails: RailConfigSchema.default({}),
  mandates: z.record(MandateConfigSchema).default({
    default: {
      daily_limit: 100,
      per_transaction_limit: 50,
      allowed_categories: ["*"],
      blocked_categories: [],
      allowed_merchants: ["*"],
      blocked_merchants: [],
      allowed_rails: ["*"],
    },
  }),
});

export type PayRouterConfig = z.infer<typeof PayRouterConfigSchema>;
export type MandateConfig = z.infer<typeof MandateConfigSchema>;
export type RailConfig = z.infer<typeof RailConfigSchema>;

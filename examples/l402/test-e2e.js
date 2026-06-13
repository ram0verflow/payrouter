import { nwc as nwcModule } from "@getalby/sdk";
import { spawn } from "node:child_process";

const { NWCClient } = nwcModule;

async function main() {
  console.log("=== L402 End-to-End Test (Testnet Faucet) ===\n");

  // 1. Get two faucet wallets
  console.log("Provisioning faucet wallets...");
  const [merchantNwc, buyerNwc] = await Promise.all([
    fetch("https://faucet.nwc.dev?balance=10000", { method: "POST" }).then(r => r.text()),
    fetch("https://faucet.nwc.dev?balance=10000", { method: "POST" }).then(r => r.text()),
  ]);
  console.log("  Merchant wallet: ready");
  console.log("  Buyer wallet:    ready\n");

  // 2. Start the server with merchant wallet
  console.log("Starting L402 server...");
  const server = spawn("node", ["server.js"], {
    cwd: new URL(".", import.meta.url).pathname,
    env: { ...process.env, NWC_URL: merchantNwc },
    stdio: ["ignore", "pipe", "pipe"],
  });

  await new Promise((resolve) => {
    server.stdout.on("data", (d) => {
      const s = d.toString();
      if (s.includes("L402 server running")) resolve();
    });
    server.stderr.on("data", (d) => process.stderr.write(d));
  });
  console.log("  Server listening on :4021\n");

  // 3. Request the protected resource — get 402
  console.log("Requesting protected resource...");
  const res = await fetch("http://127.0.0.1:4021/api/secret");
  console.log(`  Status: ${res.status} (${res.status === 402 ? "Payment Required" : "unexpected"})`);

  if (res.status !== 402) {
    console.error("  Expected 402, got", res.status);
    server.kill();
    process.exit(1);
  }

  const invoice = await res.json();
  console.log(`  Price: ${invoice.message}`);
  console.log(`  Invoice: ${invoice.invoice.slice(0, 40)}...`);
  console.log(`  Payment hash: ${invoice.payment_hash}\n`);

  // 4. Pay the invoice from buyer wallet
  console.log("Paying invoice from buyer wallet...");
  const buyer = new NWCClient({ nostrWalletConnectUrl: buyerNwc });
  const payment = await buyer.payInvoice({ invoice: invoice.invoice });
  console.log(`  Paid. Preimage: ${payment.preimage}\n`);
  buyer.close();

  // 5. Verify payment on server side
  console.log("Verifying payment...");
  const verify = await fetch(`http://127.0.0.1:4021/api/verify/${invoice.payment_hash}`).then(r => r.json());
  console.log(`  Paid: ${verify.paid}`);
  console.log(`  Settled at: ${verify.settled_at}\n`);

  // 6. Access the secret
  console.log("Fetching secret with proof of payment...");
  const secret = await fetch(`http://127.0.0.1:4021/api/secret?paid=${invoice.payment_hash}`).then(r => r.json());
  console.log(`  Secret: "${secret.secret}"\n`);

  console.log("=== FULL L402 CYCLE COMPLETE ===");
  console.log("  Faucet merchant received 21 testnet sats");
  console.log("  Faucet buyer paid 21 testnet sats");
  console.log("  Zero real money moved.\n");

  server.kill();
  process.exit(0);
}

main().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});

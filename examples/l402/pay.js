import { nwc } from "@getalby/sdk";
const { NWCClient } = nwc;

const SERVER = process.env.SERVER_URL || "http://localhost:4021";
const NWC_URL = process.env.NWC_URL;

async function main() {
  console.log(`Requesting protected resource at ${SERVER}/api/secret ...\n`);

  const res = await fetch(`${SERVER}/api/secret`);

  if (res.status !== 402) {
    console.log(`Status: ${res.status}`);
    console.log(await res.json());
    return;
  }

  const data = await res.json();
  console.log(`402 Payment Required`);
  console.log(`Price: ${data.message}`);
  console.log(`Invoice: ${data.invoice}`);
  console.log(`Payment hash: ${data.payment_hash}\n`);

  if (!NWC_URL) {
    console.log("--- Manual payment mode ---");
    console.log("Copy this invoice into Wallet of Satoshi or any LN wallet:\n");
    console.log(data.invoice);
    console.log(`\nAfter paying, run:`);
    console.log(`  curl ${SERVER}/api/verify/${data.payment_hash}`);
    console.log(`  curl "${SERVER}/api/secret?paid=${data.payment_hash}"`);
    return;
  }

  console.log("--- Auto-pay mode (NWC) ---");
  console.log("Paying invoice via NWC...\n");

  const nwc = new NWCClient({ nostrWalletConnectUrl: NWC_URL });
  try {
    const payment = await nwc.payInvoice({ invoice: data.invoice });
    console.log(`Paid. Preimage: ${payment.preimage}`);

    console.log("\nFetching secret with proof of payment...\n");
    const secretRes = await fetch(`${SERVER}/api/secret?paid=${data.payment_hash}`);
    const secret = await secretRes.json();
    console.log("Secret:", JSON.stringify(secret, null, 2));
  } catch (err) {
    console.error("Payment failed:", err.message || err);
  }
  nwc.close();
}

main().catch(console.error);

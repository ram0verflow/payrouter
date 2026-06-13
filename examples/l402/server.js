import { nwc as nwcModule } from "@getalby/sdk";
const { NWCClient } = nwcModule;
import express from "express";

const NWC_URL = process.env.NWC_URL;
if (!NWC_URL) {
  console.error("Set NWC_URL env var to your Nostr Wallet Connect string");
  console.error("  e.g. NWC_URL='nostr+walletconnect://...' node server.js");
  process.exit(1);
}

const nwc = new NWCClient({ nostrWalletConnectUrl: NWC_URL });
const PRICE_SATS = 21;
const paid = new Set();

const app = express();

app.get("/", (_req, res) => {
  res.json({
    endpoints: {
      "GET /api/secret": `Protected resource. Costs ${PRICE_SATS} sats.`,
      "GET /api/verify/:hash": "Check if an invoice has been paid.",
    },
  });
});

app.get("/api/secret", async (req, res) => {
  const preimage = req.headers["l402-preimage"];
  const paymentHash = req.headers["l402-payment-hash"];
  const paidHash = req.query.paid;

  if ((preimage && paymentHash && paid.has(paymentHash)) || (paidHash && paid.has(paidHash))) {
    res.json({
      secret: "The Times 03/Jan/2009 Chancellor on brink of second bailout for banks",
      paid_sats: PRICE_SATS,
      payment_hash: paymentHash || paidHash,
    });
    return;
  }

  try {
    const invoice = await nwc.makeInvoice({
      amount: PRICE_SATS * 1000, // NWC uses millisats
      description: `L402 access — ${PRICE_SATS} sats`,
      expiry: 600,
    });

    const bolt11 = invoice.invoice;
    const hash = invoice.payment_hash;

    res.status(402).json({
      message: `Payment required: ${PRICE_SATS} sats`,
      invoice: bolt11,
      payment_hash: hash,
      verify: `http://localhost:4021/api/verify/${hash}`,
      how_to_pay: [
        "1. Copy the invoice below",
        "2. Open Wallet of Satoshi (or any LN wallet)",
        "3. Paste / scan the invoice and pay",
        `4. Retry this request with headers: L402-Payment-Hash: ${hash} and L402-Preimage: <preimage>`,
        `   Or just GET /api/verify/${hash} to check payment status, then GET /api/secret?paid=${hash}`,
      ],
    });
  } catch (err) {
    console.error("Invoice creation failed:", err);
    res.status(500).json({ error: "Failed to create invoice" });
  }
});

app.get("/api/verify/:hash", async (req, res) => {
  const hash = req.params.hash;
  try {
    const lookup = await nwc.lookupInvoice({ payment_hash: hash });
    const isPaid = lookup.settled_at != null;
    if (isPaid) paid.add(hash);
    res.json({
      payment_hash: hash,
      paid: isPaid,
      settled_at: lookup.settled_at ?? null,
      amount_sats: PRICE_SATS,
    });
  } catch (err) {
    res.json({ payment_hash: hash, paid: false, error: String(err) });
  }
});

const PORT = 4021;
console.log("Connecting to NWC wallet...");
try {
  const info = await nwc.getInfo();
  console.log(`Wallet: ${info.alias || "connected"}`);
  const balance = await nwc.getBalance();
  console.log(`Balance: ${Math.floor(balance.balance / 1000)} sats`);
} catch (e) {
  console.log("Wallet info not available (some NWC providers skip this)");
}

app.listen(PORT, "127.0.0.1", () => {
  console.log(`\nL402 server running on http://localhost:${PORT}`);
  console.log(`\nTry: curl http://localhost:${PORT}/api/secret`);
  console.log(`Price: ${PRICE_SATS} sats per request\n`);
});

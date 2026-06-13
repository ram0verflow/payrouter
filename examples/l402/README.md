# L402 Lightning Payment Example

End-to-end HTTP 402 payment flow over Lightning Network using NWC (Nostr Wallet Connect).

A server charges 21 sats for access to a protected resource. A client pays the invoice programmatically. No real money — uses testnet faucet wallets.

## How it works

```
Client: GET /api/secret
Server: 402 Payment Required + BOLT11 invoice (21 sats)
Client: Pays invoice via NWC
Client: GET /api/verify/:hash → { paid: true }
Client: GET /api/secret?paid=:hash → { secret: "..." }
```

## Quick test (fully automated)

```bash
cd examples/l402
npm install
node test-e2e.js
```

This provisions two faucet wallets from `faucet.nwc.dev` (10,000 testnet sats each), starts the server on one, pays from the other, and prints the result. Zero configuration needed.

## Manual test

### Start the server

```bash
# Get a merchant faucet wallet
MERCHANT_NWC=$(curl -s -X POST "https://faucet.nwc.dev?balance=10000")

# Start server
NWC_URL="$MERCHANT_NWC" node server.js
```

### Pay from a second wallet

```bash
# Get a buyer faucet wallet
BUYER_NWC=$(curl -s -X POST "https://faucet.nwc.dev?balance=10000")

# Auto-pay
NWC_URL="$BUYER_NWC" node pay.js
```

Or pay manually — `node pay.js` without `NWC_URL` prints the invoice for you to paste into any Lightning wallet.

## Files

| File | Description |
|------|-------------|
| `server.js` | Express server that creates invoices via NWC and gates `/api/secret` behind L402 |
| `pay.js` | Client that requests the resource, pays the 402 invoice, and fetches the secret |
| `test-e2e.js` | Automated end-to-end test using two faucet wallets |

## Using real sats

Replace the faucet NWC string with a real NWC connection from Alby Hub, Mutiny, or any NWC-compatible wallet. Same code, real money.

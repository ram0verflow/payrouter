import type { Transaction } from "../lib/api";
import { formatCurrency, formatDateTime } from "../lib/format";
import { useState } from "react";

export default function TransactionDetail({ tx }: { tx: Transaction }) {
  const [copied, setCopied] = useState(false);

  const receipt = tx.receipt_data ? JSON.parse(tx.receipt_data) : null;

  const copyReceipt = () => {
    navigator.clipboard.writeText(JSON.stringify(receipt ?? tx, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <tr>
      <td colSpan={7} className="bg-bg-tertiary border-l-2 border-accent px-6 py-4">
        <div className="grid grid-cols-2 gap-x-12 gap-y-2 max-w-2xl">
          <Field label="Receipt ID" value={tx.id} mono />
          <Field label="Merchant" value={tx.merchant} />
          <Field label="Amount" value={formatCurrency(tx.amount, tx.currency)} mono />
          <Field label="Rail" value={tx.rail} />
          <Field label="Category" value={tx.category ?? "uncategorized"} />
          <Field label="Status" value={tx.status} status />
          <Field label="Timestamp" value={formatDateTime(tx.created_at)} mono />
          {tx.tx_reference && (
            <Field label="Transaction" value={tx.tx_reference} mono />
          )}
          {tx.description && (
            <Field label="Description" value={tx.description} />
          )}
        </div>
        <div className="mt-4 pt-3 border-t border-border flex items-center gap-3">
          <span className="text-xs text-text-tertiary">Raw receipt</span>
          <button
            onClick={copyReceipt}
            className="text-xs text-text-secondary border border-border rounded px-2 py-0.5 hover:border-border-hover hover:text-text-primary"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </td>
    </tr>
  );
}

function Field({
  label,
  value,
  mono,
  status,
}: {
  label: string;
  value: string;
  mono?: boolean;
  status?: boolean;
}) {
  let valueClass = "text-sm text-text-primary";
  if (mono) valueClass = "text-sm font-mono text-text-primary";
  if (status) {
    const color =
      value === "completed"
        ? "text-accent"
        : value === "failed"
          ? "text-status-failed"
          : value === "pending"
            ? "text-status-pending"
            : "text-text-primary";
    valueClass = `text-sm ${color}`;
  }

  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-text-tertiary">{label}</span>
      <span className={valueClass}>{value}</span>
    </div>
  );
}

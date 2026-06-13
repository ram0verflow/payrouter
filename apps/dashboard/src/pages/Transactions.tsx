import { useEffect, useState } from "react";
import LoadingBar from "../components/LoadingBar";
import TransactionDetail from "../components/TransactionDetail";
import { api, type Transaction, type StatusResponse } from "../lib/api";
import { formatCurrency, formatTime, truncateId } from "../lib/format";

const PAGE_SIZE = 10;

export default function Transactions() {
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [rail, setRail] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [status, setStatus] = useState<StatusResponse | null>(null);

  useEffect(() => {
    api.status().then(setStatus).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .transactions({ limit: 200, rail: rail === "all" ? undefined : rail })
      .then((res) => {
        setTxs(res.transactions);
        setTotal(res.count);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [rail]);

  const filtered = search
    ? txs.filter(
        (tx) =>
          tx.merchant.toLowerCase().includes(search.toLowerCase()) ||
          tx.id.toLowerCase().includes(search.toLowerCase()) ||
          (tx.tx_reference ?? "").toLowerCase().includes(search.toLowerCase()),
      )
    : txs;

  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  const rails = ["all", ...(status?.rails.map((r) => r.name) ?? [])];

  return (
    <div>
      <LoadingBar loading={loading} />
      <h1 className="text-xl font-medium text-text-primary mb-6">
        Transactions
      </h1>

      <div className="flex items-center gap-4 mb-4">
        <div className="flex gap-0">
          {rails.map((r) => (
            <button
              key={r}
              onClick={() => {
                setRail(r);
                setPage(0);
              }}
              className={`px-3 py-1.5 text-sm border-b-2 ${
                rail === r
                  ? "text-text-primary border-accent"
                  : "text-text-secondary border-transparent hover:text-text-primary"
              }`}
            >
              {r === "all" ? "All" : r}
            </button>
          ))}
        </div>
        <div className="flex-1" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          placeholder="Search by merchant, ID, or hash..."
          className="bg-bg-input border border-border rounded text-sm px-3 py-1.5 w-64 text-text-primary placeholder:text-text-tertiary"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-bg-secondary border border-border rounded p-8 text-center">
          <span className="text-sm text-text-secondary">
            {loading ? "Loading..." : "No transactions yet."}
          </span>
        </div>
      ) : (
        <>
          <div className="bg-bg-secondary border border-border rounded overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <Th>Time</Th>
                  <Th>ID</Th>
                  <Th>Merchant</Th>
                  <Th>Rail</Th>
                  <Th>Category</Th>
                  <Th>Status</Th>
                  <Th align="right">Amount</Th>
                </tr>
              </thead>
              <tbody>
                {paged.map((tx) => (
                  <>
                    <tr
                      key={tx.id}
                      onClick={() =>
                        setExpanded(expanded === tx.id ? null : tx.id)
                      }
                      className={`border-b border-border last:border-0 cursor-pointer hover:bg-bg-tertiary ${
                        expanded === tx.id ? "bg-bg-tertiary border-l-2 border-l-accent" : ""
                      }`}
                    >
                      <td className="px-4 py-2 text-sm font-mono text-text-secondary">
                        {formatTime(tx.created_at)}
                      </td>
                      <td
                        className="px-4 py-2 text-sm font-mono text-text-secondary"
                        title={tx.id}
                      >
                        {truncateId(tx.id)}
                      </td>
                      <td className="px-4 py-2 text-sm text-text-primary">
                        {tx.merchant}
                      </td>
                      <td className="px-4 py-2 text-sm text-text-secondary">
                        {tx.rail}
                      </td>
                      <td className="px-4 py-2 text-sm text-text-secondary">
                        {tx.category ?? "-"}
                      </td>
                      <td className="px-4 py-2 text-sm">
                        <StatusText status={tx.status} />
                      </td>
                      <td className="px-4 py-2 text-sm font-mono text-text-primary text-right">
                        {formatCurrency(tx.amount, tx.currency)}
                      </td>
                    </tr>
                    {expanded === tx.id && (
                      <TransactionDetail key={`${tx.id}-detail`} tx={tx} />
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between mt-3 text-sm text-text-secondary">
            <span>
              Showing {page * PAGE_SIZE + 1}-
              {Math.min((page + 1) * PAGE_SIZE, filtered.length)} of{" "}
              {filtered.length}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
                className="hover:text-text-primary disabled:text-text-disabled"
              >
                Prev
              </button>
              <button
                onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                disabled={page >= totalPages - 1}
                className="hover:text-text-primary disabled:text-text-disabled"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Th({
  children,
  align,
}: {
  children: React.ReactNode;
  align?: "right";
}) {
  return (
    <th
      className={`px-4 py-2 text-xs text-text-tertiary uppercase tracking-wider font-medium ${
        align === "right" ? "text-right" : "text-left"
      }`}
    >
      {children}
    </th>
  );
}

function StatusText({ status }: { status: string }) {
  const color =
    status === "completed"
      ? "text-accent"
      : status === "pending"
        ? "text-status-pending"
        : status === "failed"
          ? "text-status-failed"
          : "text-text-secondary";
  return <span className={color}>{status}</span>;
}

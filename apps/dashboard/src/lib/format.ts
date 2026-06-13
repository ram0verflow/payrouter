export function truncateHash(hash: string, front = 4, back = 2): string {
  if (hash.length <= front + back + 2) return hash;
  return `${hash.slice(0, front)}..${hash.slice(-back)}`;
}

export function truncateId(id: string, front = 8, back = 4): string {
  if (id.length <= front + back + 2) return id;
  return `${id.slice(0, front)}..${id.slice(-back)}`;
}

export function formatCurrency(amount: number, currency = "USD"): string {
  if (currency === "USD") {
    return `$${amount.toFixed(amount < 1 ? 3 : 2)}`;
  }
  return `${amount.toFixed(2)} ${currency}`;
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

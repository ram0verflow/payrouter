export default function StatCard({
  label,
  value,
  subtitle,
}: {
  label: string;
  value: string;
  subtitle: string;
}) {
  return (
    <div className="bg-bg-secondary border border-border rounded p-4">
      <div className="text-xs text-text-tertiary uppercase tracking-wider mb-2">
        {label}
      </div>
      <div className="text-2xl font-mono text-text-primary">{value}</div>
      <div className="text-xs text-text-secondary mt-1">{subtitle}</div>
    </div>
  );
}

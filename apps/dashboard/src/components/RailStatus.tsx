export default function RailStatus({
  name,
  active,
}: {
  name: string;
  active: boolean;
}) {
  return (
    <div className="flex items-center justify-between px-3 py-1">
      <span className="text-sm text-text-secondary">{name}</span>
      <span
        className={`text-xs ${active ? "text-accent" : "text-text-tertiary"}`}
      >
        {active ? "active" : "off"}
      </span>
    </div>
  );
}

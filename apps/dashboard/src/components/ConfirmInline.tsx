export default function ConfirmInline({
  message,
  onConfirm,
  onCancel,
}: {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <span className="text-sm text-text-secondary">
      {message}{" "}
      <button
        onClick={onConfirm}
        className="text-status-failed hover:underline"
      >
        Yes
      </button>
      {" / "}
      <button
        onClick={onCancel}
        className="text-text-secondary hover:text-text-primary"
      >
        No
      </button>
    </span>
  );
}

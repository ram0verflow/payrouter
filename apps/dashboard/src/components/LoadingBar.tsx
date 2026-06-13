export default function LoadingBar({ loading }: { loading: boolean }) {
  if (!loading) return null;
  return (
    <div className="fixed top-0 left-[200px] right-0 h-0.5 z-50 overflow-hidden">
      <div className="h-full bg-accent animate-loading" />
      <style>{`
        @keyframes loading {
          0% { width: 0; margin-left: 0; }
          50% { width: 60%; margin-left: 20%; }
          100% { width: 0; margin-left: 100%; }
        }
        .animate-loading { animation: loading 1.2s ease-in-out infinite; }
      `}</style>
    </div>
  );
}

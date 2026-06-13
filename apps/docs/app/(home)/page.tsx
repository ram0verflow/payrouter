import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex flex-col items-center justify-center min-h-[80vh] px-6 text-center">
      <h1 className="text-4xl font-bold tracking-tight mb-4">PayRouter</h1>
      <p className="text-lg text-fd-muted-foreground max-w-xl mb-8">
        Universal agentic payment router. One MCP server, every payment rail.
        Give any AI agent the ability to pay — with budget enforcement and a
        unified audit trail.
      </p>
      <div className="flex gap-4">
        <Link
          href="/docs"
          className="px-6 py-2.5 rounded-md bg-fd-primary text-fd-primary-foreground font-medium text-sm"
        >
          Get Started
        </Link>
        <a
          href="https://github.com/user/payrouter"
          className="px-6 py-2.5 rounded-md border border-fd-border text-fd-foreground font-medium text-sm"
        >
          GitHub
        </a>
      </div>
    </main>
  );
}

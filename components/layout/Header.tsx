import Link from "next/link";

export default function Header() {
  return (
    <header className="border-b border-border bg-background">
      <div className="page-container flex min-h-20 items-center justify-between gap-6 py-4">
        <Link
          href="/"
          className="inline-flex items-center gap-3 rounded-lg"
          aria-label="Reality Explorer home"
        >
          <svg
            viewBox="0 0 48 48"
            className="h-11 w-11 shrink-0 text-accent"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="24"
              cy="24"
              r="20"
              fill="currentColor"
              fillOpacity="0.08"
              stroke="currentColor"
              strokeOpacity="0.25"
            />

            <ellipse
              cx="24"
              cy="24"
              rx="19"
              ry="8"
              transform="rotate(-45 24 24)"
              stroke="currentColor"
              strokeWidth="1.7"
            />

            <ellipse
              cx="24"
              cy="24"
              rx="19"
              ry="8"
              transform="rotate(45 24 24)"
              stroke="currentColor"
              strokeWidth="1.7"
            />

            <circle
              cx="24"
              cy="24"
              r="3"
              fill="currentColor"
            />

            <circle
              cx="37"
              cy="11"
              r="2.5"
              fill="currentColor"
            />
          </svg>

          <div className="flex flex-col">
            <span className="text-xl font-semibold tracking-tight text-foreground">
              Reality Explorer
            </span>

            <span className="hidden text-xs text-muted sm:block">
              Understand how everything connects.
            </span>
          </div>
        </Link>
      </div>
    </header>
  );
}

import Link from "next/link";

const exploreItems = [
  "Discover",
  "Lab",
  "Atlas",
];

const principles = [
  "Scientific accuracy",
  "Intellectual curiosity",
  "Open exploration",
];

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="page-container py-12">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
          <div className="max-w-md">
            <Link
              href="/"
              className="inline-block rounded-md text-xl font-semibold tracking-tight text-foreground"
            >
              Reality Explorer
            </Link>

            <p className="mt-2 text-sm font-medium text-accent">
              Understand how everything connects.
            </p>

            <p className="mt-4 text-sm leading-relaxed text-muted">
              A digital playground for human curiosity.
              Explore mathematics, physics, cosmology
              and philosophy through scientific discovery
              and interactive experiments.
            </p>
          </div>

          <div>
            <h2 className="mb-4 text-sm font-semibold text-foreground">
              Explore
            </h2>

            <ul className="space-y-3">
              {exploreItems.map((item) => (
                <li
                  key={item}
                  className="text-sm text-muted"
                >
                  {item}
                  <span className="ml-2 text-xs">
                    (Coming soon)
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-sm font-semibold text-foreground">
              Our principles
            </h2>

            <ul className="space-y-3">
              {principles.map((principle) => (
                <li
                  key={principle}
                  className="text-sm text-muted"
                >
                  {principle}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted md:flex-row md:items-center md:justify-between">
          <p>© 2026 Reality Explorer</p>

          <p>
            Curiosity drives discovery.
            Evidence guides understanding.
          </p>
        </div>
      </div>
    </footer>
  );
}

interface ComingSoonProps {
  heading: string;
  children: React.ReactNode;
}

export default function ComingSoon({
  heading,
  children,
}: ComingSoonProps) {
  return (
    <section
      aria-labelledby="coming-soon-heading"
      className="page-container section-spacing"
    >
      <div className="max-w-3xl rounded-2xl border border-border bg-surface p-8">
        <h2 id="coming-soon-heading">{heading}</h2>

        <p className="mt-4 text-muted">{children}</p>
      </div>
    </section>
  );
}

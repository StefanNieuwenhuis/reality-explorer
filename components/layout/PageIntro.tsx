interface PageIntroProps {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}

export default function PageIntro({
  eyebrow,
  title,
  children,
}: PageIntroProps) {
  return (
    <header className="page-container section-spacing pb-0">
      <div className="max-w-3xl">
        <p className="mb-4 text-xs font-medium uppercase tracking-widest text-accent">
          {eyebrow}
        </p>

        <h1>{title}</h1>

        <p className="mt-4 text-lg text-muted">{children}</p>
      </div>
    </header>
  );
}

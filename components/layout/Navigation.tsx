"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigationItems = [
  { label: "Home", href: "/", available: true },
  { label: "Discover", href: "/discover", available: false },
  { label: "Lab", href: "/lab", available: false },
  { label: "Atlas", href: "/atlas", available: false },
  { label: "About", href: "/about", available: false },
];

export default function Navigation() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation">
      <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {navigationItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

          const baseClass =
            "inline-flex min-h-11 items-center border-b-2 px-1 text-sm font-medium";

          return (
            <li key={item.href}>
              {item.available ? (
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`${baseClass} ${
                    isActive
                      ? "border-accent text-accent"
                      : "border-transparent text-muted hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  title="Coming soon"
                  className={`${baseClass} cursor-not-allowed border-transparent text-muted opacity-60`}
                >
                  {item.label}
                  <span className="sr-only"> — Coming soon</span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

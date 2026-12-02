"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { sectionRoutes } from "./routes";

const navigationItems = [
  { label: "Home", href: "/" },
  ...sectionRoutes,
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
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

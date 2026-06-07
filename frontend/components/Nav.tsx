"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { useApp } from "@/lib/store";

const STEPS: { href: string; label: string; needsSession: boolean }[] = [
  { href: "/", label: "1. Upload", needsSession: false },
  { href: "/matriz", label: "2. Matriz", needsSession: true },
  { href: "/padronizar", label: "3. Padronizar", needsSession: true },
  { href: "/reducao", label: "4. Redução", needsSession: true },
  { href: "/classificar", label: "5. Classificar", needsSession: true },
  { href: "/mapa", label: "6. Mapa", needsSession: true },
  { href: "/glossario", label: "Glossário", needsSession: false },
];

export function Nav() {
  const pathname = usePathname();
  const sessionId = useApp((s) => s.sessionId);

  return (
    <nav className="border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-1 px-4 py-3 text-sm">
        <span className="mr-4 font-semibold text-slate-900 dark:text-slate-100">
          Álgebra Linear · KML
        </span>
        {STEPS.map((s) => {
          const disabled = s.needsSession && !sessionId;
          const active = pathname === s.href;
          return (
            <Link
              key={s.href}
              href={disabled ? "/" : s.href}
              aria-disabled={disabled}
              className={cn(
                "rounded-md px-3 py-1.5 transition-colors",
                active
                  ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
                disabled && "pointer-events-none opacity-40",
              )}
            >
              {s.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

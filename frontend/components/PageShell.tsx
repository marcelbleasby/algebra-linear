"use client";

import { usePathname } from "next/navigation";

import { SessionSummary } from "@/components/SessionSummary";

type Props = { children: React.ReactNode };

export function PageShell({ children }: Props) {
  const pathname = usePathname();
  const isHome = pathname === "/" || pathname === "/glossario";

  if (isHome) {
    return <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>;
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
      <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
        <div className="min-w-0 space-y-6">{children}</div>
        <SessionSummary />
      </div>
    </main>
  );
}

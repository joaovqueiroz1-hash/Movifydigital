"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clsx } from "clsx";
import { createClient } from "@/lib/supabase/client";

const navItems = [
  { href: "/client/approve", label: "Aprovações" },
  { href: "/client/calendar", label: "Calendário" },
  { href: "/client/results", label: "Resultados" },
  { href: "/client/history", label: "Histórico" },
];

interface ClientLayoutProps {
  children: React.ReactNode;
  clientName?: string;
  profile?: { name: string; email: string };
}

export function ClientLayout({ children, clientName, profile }: ClientLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-movify-light flex flex-col">
      {/* Top nav */}
      <header className="bg-movify-white border-b border-movify-border sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <div>
              <span className="font-display text-lg font-bold text-movify-dark">movify</span>
              <span className="text-[8px] tracking-[0.3em] text-movify-muted uppercase ml-1">digital</span>
            </div>
            {clientName && (
              <span className="text-sm font-medium text-movify-gray">{clientName}</span>
            )}
            <button onClick={handleLogout} className="text-sm text-movify-muted hover:text-movify-dark transition-colors">
              Sair
            </button>
          </div>

          {/* Tab nav */}
          <nav className="flex gap-1 -mb-px overflow-x-auto">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link key={item.href} href={item.href}
                  className={clsx(
                    "px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors",
                    isActive
                      ? "border-movify-dark text-movify-dark"
                      : "border-transparent text-movify-muted hover:text-movify-dark hover:border-movify-border"
                  )}>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}

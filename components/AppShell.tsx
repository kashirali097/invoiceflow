"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { seedNewUser } from "@/lib/seed";
import type { Profile } from "@/lib/types";

const NAV = [
  { href: "/app", label: "Dashboard", icon: "▦" },
  { href: "/app/invoices", label: "Invoices", icon: "▤" },
  { href: "/app/customers", label: "Customers", icon: "◉" },
  { href: "/app/reminders", label: "Reminders", icon: "✉" },
  { href: "/app/templates", label: "Templates", icon: "✎" },
  { href: "/app/settings", label: "Settings", icon: "⚙" },
];

export function useProfile(): { profile: Profile | null; loading: boolean } {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!alive) return;
      if (!data.user) {
        setLoading(false);
        return;
      }
      const { data: row } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", data.user.id)
        .single();
      let profileRow = (row as Profile) ?? null;
      if (!profileRow) {
        // Safety net for accounts created before the database trigger
        // existed: seed the profile now that a session exists, so
        // row-level security allows the insert.
        const meta = data.user.user_metadata as { business_name?: string } | null;
        await seedNewUser(data.user.id, meta?.business_name ?? "");
        const { data: retry } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", data.user.id)
          .single();
        profileRow = (retry as Profile) ?? null;
      }
      if (alive) {
        setProfile(profileRow);
        setLoading(false);
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  return { profile, loading };
}

export default function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace("/login");
      } else {
        setEmail(data.session.user.email ?? "");
        setChecking(false);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) router.replace("/login");
    });
    return () => listener.subscription.unsubscribe();
  }, [router]);

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (checking) {
    return <p className="py-20 text-center text-sm text-slate-500">Checking your sign-in…</p>;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="px-5 pb-4 pt-6">
          <Link href="/app" className="text-xl font-bold text-navy-900">
            Invoice<span className="text-brand-600">Flow</span>
          </Link>
          <p className="mt-1 truncate text-xs text-slate-500">{email}</p>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {NAV.map((item) => {
            const active =
              item.href === "/app" ? pathname === "/app" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
                  active ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <span aria-hidden>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-1 border-t border-slate-200 p-3">
          <Link
            href="/pricing"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            <span aria-hidden>★</span> Plans &amp; pricing
          </Link>
          <button
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            <span aria-hidden>→</span> Log out
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        <Link href="/app" className="text-lg font-bold text-navy-900">
          Invoice<span className="text-brand-600">Flow</span>
        </Link>
        <button onClick={signOut} className="text-sm font-medium text-slate-600">
          Log out
        </button>
      </header>

      <main className="pb-24 md:pb-10 md:pl-60">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">{children}</div>
      </main>

      {/* Mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-slate-200 bg-white py-2 md:hidden">
        {NAV.slice(0, 5).map((item) => {
          const active =
            item.href === "/app" ? pathname === "/app" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center text-[11px] font-medium ${
                active ? "text-brand-700" : "text-slate-500"
              }`}
            >
              <span className="text-lg leading-none" aria-hidden>
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

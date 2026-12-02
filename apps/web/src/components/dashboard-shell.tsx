
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Target,
  BriefcaseBusiness,
  ClipboardList,
  UserRound,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";

import { apiRequest } from "@/lib/api";

const navigation = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  { label: "Matches", href: "/dashboard/matches", icon: Target },
  { label: "Browse Jobs", href: "/dashboard/jobs", icon: BriefcaseBusiness },
  { label: "Applications", href: "/dashboard/applications", icon: ClipboardList },
  { label: "Profile", href: "/dashboard/profile", icon: UserRound },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

type User = {
  email: string;
  firstName: string | null;
};

export default function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const response = await apiRequest<{ user: User }>("/auth/me");

        if (active) {
          setUser(response.user);
        }
      } catch {
        if (active) {
          router.replace("/login");
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    void checkSession();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSignOut() {
    if (signingOut) return;

    setSigningOut(true);
    setError("");

    try {
      await apiRequest("/auth/logout", {
        method: "POST",
      });

      router.replace("/login");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign out. Please try again."
      );
      setSigningOut(false);
    }
  }

  function isActive(href: string) {
    return href === "/dashboard"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);
  }

  function NavigationLinks() {
    return (
      <>
        {navigation.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <Icon size={19} />
              {item.label}
            </Link>
          );
        })}
      </>
    );
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-xl font-bold tracking-tight text-slate-950"
            >
              JobPilot<span className="text-blue-600">.</span>
            </Link>

            <span className="hidden border-l border-slate-200 pl-3 text-xs text-slate-400 sm:block">
              Career workspace
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-slate-500 sm:block">
              {user.firstName || user.email}
            </span>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
              {(user.firstName || user.email).charAt(0).toUpperCase()}
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-slate-200 bg-white p-4 lg:hidden">
            <nav className="space-y-1">
              <NavigationLinks />
            </nav>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="mt-4 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <LogOut size={19} />
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        )}
      </header>

      <div className="flex min-h-[calc(100vh-4rem)]">
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:flex lg:flex-col">
          <nav className="flex-1 space-y-1 p-4">
            <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Workspace
            </p>
            <NavigationLinks />
          </nav>

          <div className="border-t border-slate-200 p-4">
            <Link
              href="/"
              className="mb-3 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-100"
            >
              <BriefcaseBusiness size={19} />
              Visit website
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <LogOut size={19} />
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          {error && (
            <div
              role="alert"
              className="mx-4 mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 sm:mx-6"
            >
              {error}
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}

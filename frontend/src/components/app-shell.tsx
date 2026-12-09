"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

const links = [
  { href: "/", label: "Overview", icon: "◫" },
  { href: "/forms", label: "All forms", icon: "▤" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<div className="min-h-screen bg-[#f7f8fc]" />}><ShellContent>{children}</ShellContent></Suspense>;
}

function ShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const publicPage = pathname.startsWith("/f/");
  if (publicPage) return <>{children}</>;
  return (
    <div className="min-h-screen bg-[#f7f8fc] text-slate-900 md:flex">
      <aside className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-white md:fixed md:inset-y-0 md:w-[252px] md:border-b-0 md:border-r">
        <Link href="/" className="flex h-[76px] items-center gap-3 border-b border-slate-100 px-6">
          <span className="grid size-9 place-items-center rounded-xl bg-indigo-600 text-lg font-bold text-white">F</span>
          <span className="text-xl font-bold tracking-tight">Form<span className="text-indigo-600">Flow</span></span>
        </Link>
        <nav className="flex gap-2 overflow-x-auto p-4 md:flex-col md:gap-1 md:p-4">
          <p className="hidden px-3 pb-2 pt-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400 md:block">Workspace</p>
          {links.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return <Link key={item.href} href={item.href} className={`flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-semibold transition ${active ? "bg-indigo-50 text-indigo-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}>
              <span className="w-5 text-center text-lg leading-none">{item.icon}</span>{item.label}
            </Link>;
          })}
        </nav>
        <div className="mt-auto hidden p-4 md:block">
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-700">Simple forms, clear answers.</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">Create, share, and review your forms in one place.</p>
          </div>
        </div>
      </aside>
      <div className="min-w-0 flex-1 md:ml-[252px]">
        <header className="flex h-[76px] items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8">
          <div><p className="text-xs font-medium text-slate-400">WORKSPACE</p><p className="mt-0.5 text-sm font-semibold">My forms</p></div>
          <Link href="/forms/new" className="button-primary !px-3 !py-2 text-xs sm:!px-4 sm:text-sm"><span className="text-lg leading-none">+</span><span className="hidden sm:inline">Create form</span><span className="sm:hidden">New form</span></Link>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-7 sm:px-8 sm:py-10">{children}</main>
      </div>
    </div>
  );
}

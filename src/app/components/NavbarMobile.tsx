"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Activity, ShieldCheck } from "lucide-react";

const navItems = [
  { href: "/", icon: Home, label: "แบบสำรวจ" },
  { href: "/status", icon: Activity, label: "ติดตามสถานะ" },
  { href: "/admin", icon: ShieldCheck, label: "เจ้าหน้าที่" },
];

export default function NavbarMobile() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 inset-x-0 z-[100] md:hidden bg-white/90 backdrop-blur-xl border-t border-slate-200/80 shadow-[0_-4px_24px_rgba(15,23,42,0.06)]"
    >
      <div className="flex items-center justify-around px-2 pb-[env(safe-area-inset-bottom)] h-[68px]">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center justify-center gap-1 flex-1 max-w-[110px] py-1.5 rounded-2xl transition-all duration-200 active:scale-95 ${
                isActive ? "text-emerald-700" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              {isActive && (
                <span className="absolute -top-0.5 w-8 h-1 bg-emerald-600 rounded-full" />
              )}
              <span
                className={`flex items-center justify-center w-10 h-8 rounded-xl transition-all ${
                  isActive ? "bg-emerald-100/90 text-emerald-700" : "bg-transparent"
                }`}
              >
                <item.icon className={`w-5 h-5 ${isActive ? "stroke-[2.4px]" : "stroke-[1.8px]"}`} />
              </span>
              <span className="text-[11px] font-extrabold leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

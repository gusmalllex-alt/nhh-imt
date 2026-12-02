"use client";

import React, { useState, useEffect, Suspense } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { clearProviderSession, getProviderSession } from "@/lib/providerAuth";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  Settings,
  LogOut,
  Users,
  Bell,
  Loader2,
  ListTodo,
  Activity,
  Clock,
  Star,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import logo from "../../../public/nhh.png";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const router = useRouter();
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    const checkUser = async () => {
      const providerSession = getProviderSession();
      if (providerSession) {
        setUser({
          id: providerSession.provider_id,
          email: `${providerSession.name_th} (${providerSession.hcode})`,
          isProvider: true,
        });
        setLoading(false);
        return;
      }

      if (!isSupabaseConfigured || !supabase) {
        router.push("/login");
        return;
      }
      // OWASP A01/A07: Use getUser() to verify JWT with Supabase Auth server
      const { data, error } = await supabase.auth.getUser();
      if (error || !data?.user) {
        router.push("/login");
      } else {
        setUser(data.user);
        setLoading(false);
      }
    };
    checkUser();

    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: any, session: any) => {
      if (!session && !getProviderSession()) {
        router.push("/login");
      } else if (session) {
        setUser(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, [router]);

  const handleLogout = async () => {
    clearProviderSession();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="w-16 h-16 bg-white rounded-2xl shadow-xl flex items-center justify-center mb-5 border border-slate-100">
          <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
        </div>
        <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">
          กำลังตรวจสอบสิทธิ์ผู้ดูแลระบบ...
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen md:h-screen bg-slate-50 font-sans text-slate-800 selection:bg-emerald-200">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-68 bg-gradient-to-b from-slate-950 via-slate-900 to-emerald-950 text-white flex-col shadow-2xl z-20 relative overflow-hidden shrink-0">
        <div className="absolute inset-0 bg-grid-pattern opacity-40 pointer-events-none" />

        <div className="p-5 border-b border-white/10 relative z-10">
          <Link href="/" className="flex items-center gap-3.5 group">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg border border-emerald-400/30">
              <Image
                src={logo}
                alt="Logo"
                width={26}
                height={26}
                className="brightness-0 invert"
              />
            </div>
            <div>
              <h1 className="font-extrabold text-lg leading-none tracking-tight text-white">
                IMT ADMIN
              </h1>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <p className="text-[10px] text-emerald-300 font-bold uppercase tracking-widest">
                  Nonghan Hub
                </p>
              </div>
            </div>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar relative z-10 p-3">
          <Suspense
            fallback={
              <div className="p-8 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-emerald-500 mx-auto" />
              </div>
            }
          >
            <AdminSidebarContent />
          </Suspense>
        </div>

        <div className="p-4 border-t border-white/10 bg-black/20 relative z-10 space-y-1.5">
          <Link
            href="/admin/settings"
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-300 hover:bg-white/10 hover:text-white transition-all font-bold text-sm"
          >
            <Settings className="w-4 h-4 opacity-80" />
            ตั้งค่าระบบ
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-all font-bold text-sm"
          >
            <LogOut className="w-4 h-4 opacity-80" />
            ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 md:overflow-hidden bg-slate-50 bg-dot-slate relative">
        {/* Top Header */}
        <header className="h-16 bg-white/90 backdrop-blur-xl border-b border-slate-200/80 flex items-center justify-between px-4 sm:px-6 z-20 sticky top-0 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="md:hidden w-8 h-8 rounded-lg bg-emerald-700 flex items-center justify-center">
              <Image
                src={logo}
                alt="Logo"
                width={20}
                height={20}
                className="brightness-0 invert"
              />
            </div>
            <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[11px] font-bold text-slate-700">
                <span className="hidden sm:inline">IMT Management </span>Portal
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 relative">
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowHistory(!showHistory)}
                aria-label="ประวัติการเข้าใช้งาน"
                className={`relative p-2.5 transition-all rounded-xl border ${
                  showHistory
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-white text-slate-500 hover:text-emerald-700 border-slate-200"
                }`}
              >
                <Bell className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full" />
              </button>

              {showHistory && (
                <>
                  <div
                    className="fixed inset-0 z-40 bg-slate-900/10"
                    onClick={() => setShowHistory(false)}
                  />
                  <div className="fixed sm:absolute right-4 sm:right-0 top-16 sm:top-auto sm:mt-3 w-[calc(100vw-2rem)] sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
                    <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                      <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
                        <Activity className="w-4 h-4 text-emerald-600" /> ประวัติการเข้าใช้งาน
                      </h3>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                        Recent Logs
                      </span>
                    </div>
                    <div className="max-h-[320px] overflow-y-auto custom-scrollbar">
                      <LoginHistoryList userEmail={user?.email} />
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-2.5 bg-slate-50 pl-3 pr-1.5 py-1 rounded-full border border-slate-200/80">
              <div className="text-right hidden sm:flex flex-col justify-center">
                <span className="text-[11px] font-extrabold text-slate-900 leading-none">
                  เจ้าหน้าที่ IMT
                </span>
                <span className="text-[10px] font-semibold text-emerald-700 mt-0.5 max-w-[160px] truncate">
                  {user?.email}
                </span>
              </div>
              <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-xs">
                {user?.email?.substring(0, 2).toUpperCase() || "AD"}
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Admin Sub-Navigation */}
        <div className="md:hidden sticky top-16 z-10 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
          <div className="flex items-center gap-2 px-4 py-2.5 overflow-x-auto scrollbar-hide">
            <Suspense fallback={<Loader2 className="w-4 h-4 animate-spin text-emerald-500 mx-auto" />}>
              <AdminMobileNav onLogout={handleLogout} />
            </Suspense>
          </div>
        </div>

        {/* Page Body */}
        <div className="flex-1 md:overflow-y-auto p-4 sm:p-6 md:p-8 custom-scrollbar">
          <div className="max-w-7xl mx-auto min-h-full flex flex-col">
            <div className="flex-1">{children}</div>

            <footer className="mt-12 py-6 border-t border-slate-200/80 text-center">
              <p className="text-[11px] font-bold text-slate-400">
                พัฒนาโดย <span className="text-emerald-700">กลุ่มงานสุขภาพดิจิทัล</span> · โรงพยาบาลหนองหาน
                <span className="hidden sm:inline"> | นายศุภชัย สุนารักษ์ นักวิชาการสถิติ</span>
              </p>
            </footer>
          </div>
        </div>
      </main>
    </div>
  );
}

function AdminSidebarContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = searchParams.get("view");

  const links = [
    {
      href: "/admin?view=dashboard",
      icon: LayoutDashboard,
      label: "Dashboard",
      isActive: pathname === "/admin" && (!view || view === "dashboard"),
    },
    {
      href: "/admin?view=requests",
      icon: ListTodo,
      label: "จัดการคำขอทั้งหมด",
      isActive: pathname === "/admin" && view === "requests",
    },
    {
      href: "/admin?view=evaluations",
      icon: Star,
      label: "แบบประเมินความพึงพอใจ",
      isActive: pathname === "/admin" && view === "evaluations",
    },
    {
      href: "/admin/users",
      icon: Users,
      label: "จัดการบุคลากร",
      isActive: pathname.startsWith("/admin/users"),
    },
  ];

  return (
    <nav className="flex-1 space-y-1.5 mt-2">
      {links.map((link, idx) => (
        <Link
          key={idx}
          href={link.href}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold text-sm ${
            link.isActive
              ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-900/30"
              : "text-slate-400 hover:text-white hover:bg-white/5"
          }`}
        >
          <link.icon className="w-4 h-4 shrink-0" />
          <span className="truncate">{link.label}</span>
        </Link>
      ))}
    </nav>
  );
}

function LoginHistoryList({ userEmail }: { userEmail: string | undefined }) {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      if (!userEmail || !supabase) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("login_history")
        .select("*")
        .eq("email", userEmail)
        .order("login_at", { ascending: false })
        .limit(10);

      if (!error && data) {
        setLogs(data);
      }
      setLoading(false);
    };
    fetchLogs();
  }, [userEmail]);

  if (loading)
    return (
      <div className="p-10 text-center">
        <Loader2 className="w-5 h-5 animate-spin mx-auto text-emerald-500" />
      </div>
    );

  if (logs.length === 0)
    return (
      <div className="p-8 text-center">
        <Clock className="w-6 h-6 text-slate-300 mx-auto mb-2" />
        <div className="text-xs font-bold text-slate-400">ยังไม่มีประวัติการใช้งาน</div>
      </div>
    );

  return (
    <div className="divide-y divide-slate-100">
      {logs.map((log) => (
        <div key={log.id} className="p-4 hover:bg-slate-50 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">เข้าสู่ระบบสำเร็จ</div>
            <div className="text-[11px] text-slate-500">
              {new Date(log.login_at).toLocaleString("th-TH", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function AdminMobileNav({ onLogout }: { onLogout: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = searchParams.get("view");

  const links = [
    {
      href: "/admin?view=dashboard",
      icon: LayoutDashboard,
      label: "Dashboard",
      isActive: pathname === "/admin" && (!view || view === "dashboard"),
    },
    {
      href: "/admin?view=requests",
      icon: ListTodo,
      label: "คำขอ",
      isActive: pathname === "/admin" && view === "requests",
    },
    {
      href: "/admin?view=evaluations",
      icon: Star,
      label: "ประเมิน",
      isActive: pathname === "/admin" && view === "evaluations",
    },
    {
      href: "/admin/users",
      icon: Users,
      label: "บุคลากร",
      isActive: pathname.startsWith("/admin/users"),
    },
    {
      href: "/admin/settings",
      icon: Settings,
      label: "ตั้งค่า",
      isActive: pathname.startsWith("/admin/settings"),
    },
  ];

  return (
    <>
      {links.map((link, idx) => (
        <Link
          key={idx}
          href={link.href}
          className={`flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-all active:scale-95 whitespace-nowrap ${
            link.isActive
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          <link.icon className="w-3.5 h-3.5" />
          {link.label}
        </Link>
      ))}
      <button
        type="button"
        onClick={onLogout}
        className="flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-rose-50 text-rose-600 hover:bg-rose-100 transition-all active:scale-95 whitespace-nowrap"
      >
        <LogOut className="w-3.5 h-3.5" />
        ออก
      </button>
    </>
  );
}

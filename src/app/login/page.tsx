"use client";

import { useState, useEffect } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { isValidEmail, sanitizeText } from "@/lib/security";
import {
  buildProviderAuthorizeUrl,
  exchangeCodeWithBackend,
  getProviderRedirectUri,
  getProviderSession,
  HOSPITAL_CODE,
  HOSPITAL_NAME,
  PROVIDER_OAUTH_CONFIG,
  ProviderEnv,
  saveProviderSession,
  verifyAndConsumeOAuthState,
} from "@/lib/providerAuth";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Home,
  Eye,
  EyeOff,
  Building2,
  BadgeCheck,
} from "lucide-react";
import logo from "../../../public/nhh.png";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 60_000;

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [providerLoading, setProviderLoading] = useState(false);
  const [providerEnv, setProviderEnv] = useState<ProviderEnv>("prd");
  const [error, setError] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const router = useRouter();

  useEffect(() => {
    const handleInitAndOAuthCallback = async () => {
      // 1. Check existing Provider ID session
      if (getProviderSession()) {
        router.push("/admin");
        return;
      }

      // 2. Handle MOPH Health ID / Provider ID OAuth callback (?code=...&state=...)
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");
        const state = params.get("state");
        const oauthError = params.get("error");

        if (oauthError) {
          window.history.replaceState({}, "", window.location.pathname);
          setError("ยกเลิกการเข้าสู่ระบบผ่าน Health ID / Provider ID");
          return;
        }

        if (code) {
          setProviderLoading(true);
          setError(null);
          const { valid, env } = verifyAndConsumeOAuthState(state);
          const redirectUri = getProviderRedirectUri();
          // Clean authorization code from URL bar & browser history
          window.history.replaceState({}, "", window.location.pathname);

          if (!valid) {
            setProviderLoading(false);
            setError("การตรวจสอบความปลอดภัย (OAuth State) ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง");
            return;
          }

          const result = await exchangeCodeWithBackend(code, env, redirectUri);
          if (result.success && result.profile) {
            saveProviderSession(result.profile);
            router.push("/admin");
            return;
          }

          setProviderLoading(false);
          setError(
            result.message ||
              "ไม่สามารถเข้าสู่ระบบด้วย Provider ID ได้ กรุณาตรวจสอบการตั้งค่า Edge Function"
          );
          return;
        }
      }

      // 3. Check existing Supabase Auth session
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getUser();
        if (data?.user) {
          router.push("/admin");
        }
      }
    };

    handleInitAndOAuthCallback();
  }, [router]);

  const handleProviderLogin = () => {
    setError(null);
    setProviderLoading(true);
    const url = buildProviderAuthorizeUrl(providerEnv);
    window.location.href = url;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (lockedUntil && Date.now() < lockedUntil) {
      const secs = Math.ceil((lockedUntil - Date.now()) / 1000);
      setError(`พยายามเข้าสู่ระบบผิดพลาดหลายครั้ง กรุณารอ ${secs} วินาที`);
      return;
    }

    const cleanEmail = sanitizeText(email, 254);
    if (!isValidEmail(cleanEmail) || !password) {
      setError("กรุณากรอกอีเมลและรหัสผ่านให้ถูกต้อง");
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setError("ระบบยังไม่ได้ตั้งค่าเชื่อมต่อฐานข้อมูล");
      return;
    }

    setLoading(true);

    try {
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (signInErr) {
        const nextAttempts = failedAttempts + 1;
        setFailedAttempts(nextAttempts);
        if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
          setLockedUntil(Date.now() + LOCKOUT_MS);
          setFailedAttempts(0);
          setError("พยายามเข้าสู่ระบบผิดพลาดเกินกำหนด กรุณารอ 60 วินาที");
        } else {
          setError("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
        }
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        try {
          await supabase.from("login_history").insert({
            user_id: user.id,
            email: user.email,
            login_at: new Date().toISOString(),
          });
        } catch {
          // Do not block login if audit table fails
        }
      }

      router.push("/admin");
    } catch {
      setError("ไม่สามารถเข้าสู่ระบบได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 selection:bg-emerald-200">
      {/* Left Panel - Branding (Desktop) */}
      <div className="hidden lg:flex lg:w-5/12 xl:w-1/2 relative flex-col items-center justify-between overflow-hidden py-14 px-10 text-center bg-gradient-to-br from-[#003820] via-[#004d30] to-[#0f172a]">
        <div className="absolute inset-0 bg-grid-pattern pointer-events-none" />
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-500/15 rounded-full blur-[100px] pointer-events-none" />

        <div className="w-full flex justify-start relative z-10">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-emerald-100 hover:text-white font-bold text-xs transition-all"
          >
            <Home className="w-4 h-4" />
            <span>กลับหน้าหลัก</span>
          </Link>
        </div>

        <div className="relative z-10 flex flex-col items-center max-w-lg mx-auto">
          <div className="mb-8 animate-float">
            <div className="w-32 h-32 bg-white/10 backdrop-blur-md rounded-3xl flex items-center justify-center p-5 border border-white/20 shadow-2xl">
              <Image
                src={logo}
                alt="Nonghan Hospital Logo"
                width={96}
                height={96}
                className="object-contain drop-shadow-xl"
                priority
              />
            </div>
          </div>

          <h1 className="text-3xl xl:text-4xl font-extrabold text-white leading-tight tracking-tight mb-3">
            Web site {HOSPITAL_NAME} <br />
            <span className="text-emerald-400">IMT Service Hub</span>
          </h1>
          <p className="text-emerald-100/75 font-semibold text-sm uppercase tracking-widest">
            Digital Health Strategy Unit · รหัสหน่วยบริการ {HOSPITAL_CODE}
          </p>
          <div className="w-20 h-1 bg-emerald-400 rounded-full mt-8" />
        </div>

        <div className="relative z-10">
          <div className="inline-flex items-center gap-3 px-6 py-3 rounded-2xl bg-black/25 border border-white/10 text-emerald-50 font-bold text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            {HOSPITAL_NAME} [{HOSPITAL_CODE}] · สังกัดสำนักงานสาธารณสุขจังหวัดอุดรธานี
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="w-full lg:w-7/12 xl:w-1/2 flex items-center justify-center p-4 sm:p-8 lg:p-10 bg-slate-50 bg-dot-slate">
        <div className="w-full max-w-md space-y-5">
          {/* Mobile Header */}
          <div className="lg:hidden text-center space-y-2.5">
            <div className="w-18 h-18 bg-white rounded-2xl mx-auto flex items-center justify-center p-3 shadow-lg border border-slate-100">
              <Image
                src={logo}
                alt="Nonghan Hospital Logo"
                width={52}
                height={52}
                className="object-contain"
              />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                เข้าสู่ระบบ {HOSPITAL_NAME}
              </h1>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                รหัสหน่วยบริการ {HOSPITAL_CODE} · กลุ่มงานสุขภาพดิจิทัล
              </p>
            </div>
          </div>

          <div className="hidden lg:block">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-1.5">
              ยินดีต้อนรับเจ้าหน้าที่
            </h2>
            <p className="text-slate-500 font-medium text-sm">
              เข้าสู่ระบบ Web site {HOSPITAL_NAME} ({HOSPITAL_CODE})
            </p>
          </div>

          {/* Main Card */}
          <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-100 p-5 sm:p-7 space-y-6">
            {error && (
              <div className="bg-rose-50 border border-rose-200 p-3.5 rounded-2xl flex items-start gap-3 animate-shake">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm font-bold text-rose-900 leading-snug">{error}</p>
              </div>
            )}

            {/* Provider ID Section */}
            <div className="bg-gradient-to-br from-emerald-50 via-teal-50/60 to-white border border-emerald-200/80 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shrink-0">
                    <BadgeCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 leading-tight">
                      เข้าสู่ระบบด้วย Provider ID
                    </h3>
                    <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1 mt-0.5">
                      <Building2 className="w-3 h-3" /> {HOSPITAL_NAME} [{HOSPITAL_CODE}]
                    </p>
                  </div>
                </div>
              </div>

              {/* Environment Selector (PRD / UAT) */}
              <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-xl border border-emerald-100">
                {(["prd", "uat"] as ProviderEnv[]).map((envKey) => (
                  <button
                    key={envKey}
                    type="button"
                    disabled={providerLoading}
                    onClick={() => setProviderEnv(envKey)}
                    className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all ${
                      providerEnv === envKey
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {PROVIDER_OAUTH_CONFIG[envKey].label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={providerLoading}
                onClick={handleProviderLogin}
                className="w-full py-3.5 px-4 bg-gradient-to-r from-[#003820] via-[#004d30] to-emerald-600 hover:opacity-95 text-white rounded-xl font-extrabold text-sm shadow-lg shadow-emerald-900/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 disabled:opacity-60"
              >
                {providerLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>กำลังยืนยันตัวตน Provider ID...</span>
                  </>
                ) : (
                  <>
                    <BadgeCheck className="w-5 h-5 text-emerald-300" />
                    <span>Login with Provider ID (Health ID)</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

            {/* Divider */}
            <div className="relative flex items-center justify-center">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">
                หรือบัญชีเจ้าหน้าที่
              </span>
              <div className="border-t border-slate-200 w-full" />
            </div>

            {/* Standard Staff Email & Password Form */}
            <form onSubmit={handleLogin} className="space-y-4">
              {!isSupabaseConfigured && (
                <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-2xl flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-amber-900">Database Not Configured</p>
                    <p className="text-[11px] text-amber-700">กรุณาตรวจสอบ Environment Config</p>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="email" className="text-xs font-bold text-slate-700 block">
                  อีเมลบุคลากร (Staff Email)
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-3 outline-none font-medium text-base sm:text-sm text-slate-900 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all"
                    placeholder="name@nonghan.go.th"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="text-xs font-bold text-slate-700 block">
                  รหัสผ่าน (Password)
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-11 py-3 outline-none font-medium text-base sm:text-sm text-slate-900 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || providerLoading}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3.5 rounded-xl font-extrabold text-sm shadow-md active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>กำลังตรวจสอบสิทธิ์...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>เข้าสู่ระบบด้วยอีเมล</span>
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 text-center space-y-2">
              <Link
                href="/"
                className="lg:hidden inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
              >
                <Home className="w-3.5 h-3.5" /> กลับหน้าแบบสำรวจ
              </Link>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                {HOSPITAL_NAME} [{HOSPITAL_CODE}] · NHH IMT 2026
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * MOPH Health ID + Provider ID OAuth 2.0 Helper
 * Hospital: โรงพยาบาลหนองหาน [11018]
 * Service: ระบบสำรวจความต้องการสารสนเทศ โรงพยาบาลหนองหาน
 *
 * SECURITY (OWASP A02/A05):
 * Only public OAuth client_id and authorize URLs live in the browser bundle.
 * Client Secrets MUST remain on the backend (Supabase Edge Function secrets).
 */

export type ProviderEnv = "prd" | "uat";

export interface ProviderUserSession {
  provider_id: string;
  account_id: string;
  name_th: string;
  name_eng?: string;
  position_type?: string;
  hcode: string;
  hname_th: string;
  env: ProviderEnv;
  authenticated_at: string;
  expires_at: number;
}

export const HOSPITAL_CODE = "11018";
export const HOSPITAL_NAME = "โรงพยาบาลหนองหาน";

export const PROVIDER_OAUTH_CONFIG: Record<
  ProviderEnv,
  {
    label: string;
    healthIdBaseUrl: string;
    healthIdClientId: string;
  }
> = {
  prd: {
    label: "Production (PRD)",
    healthIdBaseUrl: "https://moph.id.th",
    healthIdClientId: "0196a539-4617-78c8-8de0-b9d216c947e4",
  },
  uat: {
    label: "Testing (UAT)",
    healthIdBaseUrl: "https://uat-moph.id.th",
    healthIdClientId: "0196a534-c120-75f0-ba25-acf5ed1ff79f",
  },
};

const STATE_STORAGE_KEY = "nhh_provider_oauth_state";
const ENV_STORAGE_KEY = "nhh_provider_oauth_env";
const SESSION_STORAGE_KEY = "nhh_provider_session";

export function getProviderRedirectUri(): string {
  if (typeof window === "undefined") return "";
  // Matches next.config.ts basePath: '/nhh-imt' and trailingSlash: true
  const basePath = window.location.pathname.startsWith("/nhh-imt") ? "/nhh-imt" : "";
  return `${window.location.origin}${basePath}/login/`;
}

/**
 * Build MOPH Health ID OAuth Authorize URL with CSRF state parameter.
 */
export function buildProviderAuthorizeUrl(env: ProviderEnv): string {
  const cfg = PROVIDER_OAUTH_CONFIG[env];
  const state =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}_${Math.random().toString(36).slice(2)}`;

  if (typeof window !== "undefined") {
    sessionStorage.setItem(STATE_STORAGE_KEY, state);
    sessionStorage.setItem(ENV_STORAGE_KEY, env);
  }

  const redirectUri = getProviderRedirectUri();
  const params = new URLSearchParams({
    client_id: cfg.healthIdClientId,
    redirect_uri: redirectUri,
    response_type: "code",
    state,
  });

  return `${cfg.healthIdBaseUrl}/oauth/redirect?${params.toString()}`;
}

export function verifyAndConsumeOAuthState(returnedState: string | null): {
  valid: boolean;
  env: ProviderEnv;
} {
  if (typeof window === "undefined") return { valid: false, env: "prd" };
  const expectedState = sessionStorage.getItem(STATE_STORAGE_KEY);
  const savedEnv = (sessionStorage.getItem(ENV_STORAGE_KEY) as ProviderEnv) || "prd";

  sessionStorage.removeItem(STATE_STORAGE_KEY);
  sessionStorage.removeItem(ENV_STORAGE_KEY);

  if (!expectedState || !returnedState || expectedState !== returnedState) {
    return { valid: false, env: savedEnv };
  }

  return { valid: true, env: savedEnv };
}

export function getProviderAuthEndpoint(): string | null {
  const customEndpoint = process.env.NEXT_PUBLIC_PROVIDER_AUTH_ENDPOINT;
  if (customEndpoint) return customEndpoint;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabaseUrl) {
    return `${supabaseUrl.replace(/\/$/, "")}/functions/v1/provider-auth`;
  }
  return null;
}

export async function exchangeCodeWithBackend(
  code: string,
  env: ProviderEnv,
  redirectUri: string
): Promise<{
  success: boolean;
  profile?: ProviderUserSession;
  message?: string;
}> {
  const endpoint = getProviderAuthEndpoint();
  if (!endpoint) {
    return {
      success: false,
      message: "ยังไม่ได้ตั้งค่า Backend Endpoint สำหรับแลก Token (NEXT_PUBLIC_SUPABASE_URL)",
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (anonKey) {
      headers["Authorization"] = `Bearer ${anonKey}`;
      headers["apikey"] = anonKey;
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({ code, env, redirect_uri: redirectUri }),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success || !data?.profile) {
      return {
        success: false,
        message: data?.message || `ไม่สามารถยืนยันตัวตนกับ Provider ID ได้ (HTTP ${res.status})`,
      };
    }

    const profile = data.profile as ProviderUserSession;
    if (String(profile.hcode || "").trim() !== HOSPITAL_CODE) {
      return {
        success: false,
        message: `อนุญาตเฉพาะบุคลากรสังกัดโรงพยาบาลหนองหาน (${HOSPITAL_CODE}) เท่านั้น`,
      };
    }

    return { success: true, profile };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        success: false,
        message: "การเชื่อมต่อกับ Provider ID ใช้เวลานานเกินไป (Timeout 30s) กรุณาลองใหม่อีกครั้ง",
      };
    }
    const msg = err instanceof Error ? err.message : "เชื่อมต่อเซิร์ฟเวอร์ยืนยันตัวตนไม่สำเร็จ";
    return { success: false, message: msg };
  } finally {
    clearTimeout(timeout);
  }
}

export function saveProviderSession(profile: ProviderUserSession): void {
  if (typeof window === "undefined") return;
  if (String(profile.hcode || "").trim() !== HOSPITAL_CODE) return;
  sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(profile));
}

export function getProviderSession(): ProviderUserSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ProviderUserSession;
    if (
      !parsed?.provider_id ||
      String(parsed.hcode || "").trim() !== HOSPITAL_CODE ||
      Date.now() > parsed.expires_at
    ) {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearProviderSession(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(SESSION_STORAGE_KEY);
}

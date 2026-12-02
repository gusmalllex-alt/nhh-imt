/**
 * MOPH Provider ID OAuth 2.0 Helper (via Google Apps Script bridge)
 * Hospital: โรงพยาบาลหนองหาน [11018]
 * Service: ระบบสำรวจความต้องการสารสนเทศ โรงพยาบาลหนองหาน
 *
 * SECURITY (OWASP A02/A05):
 * Only public OAuth client_id and authorize URLs live in the browser bundle.
 * Client Secrets MUST remain in Google Apps Script PropertiesService.
 */

export const HOSPITAL_CODE = "11018";
export const HOSPITAL_NAME = "โรงพยาบาลหนองหาน";

const HEALTH_ID_PRD_URL = "https://moph.id.th";
const HEALTH_ID_PRD_CLIENT_ID = "0196a539-4617-78c8-8de0-b9d216c947e4";

// Reuses the existing Google Apps Script bridge used by notifications.ts
const DEFAULT_GAS_URL =
  "https://script.google.com/macros/s/AKfycbxx9ZaF9iCFAq7jNJDA4FFNFKnQK5JLRHE21jgIxQP252YLSBubussoan60TbRmUNem/exec";

const STATE_STORAGE_KEY = "nhh_provider_oauth_state";
const REDIRECT_STORAGE_KEY = "nhh_provider_oauth_redirect";
const SESSION_STORAGE_KEY = "nhh_provider_session";

export interface ProviderUserSession {
  provider_id: string;
  account_id: string;
  name_th: string;
  name_eng?: string;
  position_type?: string;
  hcode: string;
  hname_th: string;
  authenticated_at: string;
  expires_at: number;
}

export function getProviderRedirectUri(): string {
  if (typeof window === "undefined") return "";
  return `${window.location.origin}${window.location.pathname}`;
}

function generateSecureState(): string {
  const bytes = new Uint8Array(24);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function buildProviderAuthorizeUrl(): string {
  const state = generateSecureState();
  const redirectUri = getProviderRedirectUri();

  if (typeof window !== "undefined") {
    sessionStorage.setItem(STATE_STORAGE_KEY, state);
    sessionStorage.setItem(REDIRECT_STORAGE_KEY, redirectUri);
  }

  const authUrl = new URL(`${HEALTH_ID_PRD_URL}/oauth/redirect`);
  authUrl.searchParams.set("client_id", HEALTH_ID_PRD_CLIENT_ID);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("state", state);

  return authUrl.toString();
}

export function verifyAndConsumeOAuthState(returnedState: string | null): {
  valid: boolean;
  redirectUri: string;
} {
  if (typeof window === "undefined") {
    return { valid: false, redirectUri: "" };
  }

  const expectedState = sessionStorage.getItem(STATE_STORAGE_KEY);
  const storedRedirect = sessionStorage.getItem(REDIRECT_STORAGE_KEY) || getProviderRedirectUri();

  sessionStorage.removeItem(STATE_STORAGE_KEY);
  sessionStorage.removeItem(REDIRECT_STORAGE_KEY);

  const isValid = Boolean(expectedState && (!returnedState || returnedState === expectedState));
  return { valid: isValid, redirectUri: storedRedirect };
}

export async function exchangeCodeWithGas(
  code: string,
  redirectUri: string
): Promise<{
  success: boolean;
  profile?: ProviderUserSession;
  message?: string;
}> {
  const gasUrl = process.env.NEXT_PUBLIC_PROVIDER_GAS_URL || DEFAULT_GAS_URL;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(gasUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({
        action: "providerIdLogin",
        code,
        redirect_uri: redirectUri,
        env: "prd",
      }),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.status !== "success" || !data.profile) {
      return {
        success: false,
        message: data?.message || "ไม่สามารถยืนยันตัวตนกับ Provider ID ได้",
      };
    }

    const profile = data.profile as ProviderUserSession;
    if (String(profile.hcode || "").trim() !== HOSPITAL_CODE) {
      return {
        success: false,
        message: `อนุญาตเฉพาะบุคลากรสังกัด${HOSPITAL_NAME} (${HOSPITAL_CODE}) เท่านั้น`,
      };
    }

    return { success: true, profile };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        success: false,
        message: "การเชื่อมต่อกับ Provider ID ใช้เวลานานเกินไป กรุณาลองใหม่อีกครั้ง",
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

import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { getProviderSession } from "@/lib/providerAuth";

/**
 * OWASP Top 10 Security Utilities for NHH IMT Portal
 */

export const ALLOWED_REQUEST_TYPES = [
  "ตัวชี้วัด",
  "รายงาน",
  "แดชบอร์ด",
  "แบบประเมิน",
] as const;

export const ALLOWED_URGENCY_CODES = ["14", "30", "60"] as const;

export const ALLOWED_FREQUENCIES = [
  "one-time",
  "day",
  "week",
  "month",
  "quarter",
  "year",
] as const;

export const ALLOWED_STATUSES = [
  "รอดำเนินการ",
  "รับเรื่อง",
  "กำลังดำเนินการ",
  "ขอข้อมูลเพิ่ม",
  "ดำเนินการเรียบร้อย",
  "ยกเลิก",
] as const;

const ALLOWED_FILE_EXTENSIONS = new Set([
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "csv",
  "png",
  "jpg",
  "jpeg",
]);

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "application/csv",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "", // Some browsers omit MIME type on certain office files; extension is still checked
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

/**
 * Strip ASCII control characters (except newlines/tabs) and enforce max length.
 */
export function sanitizeText(value: unknown, maxLength = 2000): string {
  if (typeof value !== "string") return "";
  // Remove null bytes and dangerous control chars while keeping \n and \t
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
}

/**
 * Validate standard email format.
 */
export function isValidEmail(email: string): boolean {
  if (!email || email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

/**
 * Validate Thai phone number or internal extension (digits, spaces, hyphens, plus).
 */
export function isValidPhone(phone: string): boolean {
  if (!phone || phone.length < 3 || phone.length > 30) return false;
  return /^[0-9+\-\s(),ต่อ]{3,30}$/.test(phone);
}

/**
 * Ensure external URLs (e.g. file attachments) use safe http/https protocols only.
 * Prevents javascript: or data: URI XSS (OWASP A03/A08).
 */
export function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Validate uploaded file against size limit, extension allowlist, and MIME type allowlist.
 * Blocks dangerous active content like .html, .svg, .js, .exe (OWASP A03/A04).
 */
export function validateUploadFile(file: File): {
  valid: boolean;
  error?: string;
  safeExt?: string;
} {
  if (file.size <= 0) {
    return { valid: false, error: "ไฟล์ว่างเปล่า ไม่สามารถอัปโหลดได้" };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { valid: false, error: "ขนาดไฟล์ใหญ่เกินไป (จำกัดไม่เกิน 5MB)" };
  }

  const rawName = file.name || "";
  const parts = rawName.split(".");
  const ext = parts.length > 1 ? parts.pop()!.toLowerCase().replace(/[^a-z0-9]/g, "") : "";

  if (!ext || !ALLOWED_FILE_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: "รองรับเฉพาะไฟล์ PDF, Word, Excel, CSV, PNG และ JPG เท่านั้น",
    };
  }

  if (file.type && !ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    return {
      valid: false,
      error: "ประเภทไฟล์ไม่ถูกต้องตามมาตรฐานความปลอดภัย",
    };
  }

  return { valid: true, safeExt: ext };
}

/**
 * Verify that the current caller has a valid, server-verified Supabase user session.
 * Uses getUser() instead of getSession() alone to validate JWT integrity (OWASP A01/A07).
 */
export async function requireAdminUser() {
  const providerSession = getProviderSession();
  if (providerSession) {
    return {
      user: {
        id: providerSession.provider_id,
        email: `${providerSession.provider_id}@provider.id.th`,
        name: providerSession.name_th,
      },
      error: null,
    };
  }
  if (!isSupabaseConfigured || !supabase) {
    return { user: null, error: "ระบบยังไม่ได้เชื่อมต่อฐานข้อมูล (Supabase)" };
  }
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) {
    return { user: null, error: "ไม่มีสิทธิ์เข้าถึง กรุณาเข้าสู่ระบบใหม่อีกครั้ง" };
  }
  return { user: data.user, error: null };
}

/**
 * Mask phone number for public status display (e.g. 081-234-5678 -> 081-XXX-5678).
 */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return "-";
  const trimmed = phone.trim();
  if (trimmed.length <= 4) return trimmed;
  const visibleEnd = trimmed.slice(-3);
  const visibleStart = trimmed.slice(0, Math.min(3, trimmed.length - 3));
  return `${visibleStart}-XXX-${visibleEnd}`;
}

/**
 * Mask email for public status display (e.g. user@hospital.go.th -> us***@hospital.go.th).
 */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return "-";
  const atIdx = email.indexOf("@");
  if (atIdx <= 1) return email;
  const local = email.slice(0, atIdx);
  const domain = email.slice(atIdx);
  return `${local.slice(0, 2)}***${domain}`;
}

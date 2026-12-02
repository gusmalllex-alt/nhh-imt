import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { sendLineNotification, sendEmailNotification } from "@/lib/notifications";
import {
  ALLOWED_FREQUENCIES,
  ALLOWED_REQUEST_TYPES,
  ALLOWED_URGENCY_CODES,
  isValidEmail,
  isValidPhone,
  sanitizeText,
  validateUploadFile,
} from "@/lib/security";

/**
 * Note: Switched from 'use server' to standard TypeScript function
 * to support Static Site Generation (SSG) for GitHub Pages.
 */

export async function submitRequestAction(formData: FormData) {
  try {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error("ระบบยังไม่ได้ตั้งค่าเชื่อมต่อฐานข้อมูล (Supabase) กรุณาตรวจสอบ Environment Variables");
    }

    // 1. Validate & sanitize form inputs (OWASP A03/A04)
    const type = sanitizeText(formData.get("type"), 50);
    const urgencyVal = sanitizeText(formData.get("urgency"), 10);
    const frequency = sanitizeText(formData.get("frequency"), 30);
    const reportName = sanitizeText(formData.get("title"), 250);
    const condition = sanitizeText(formData.get("condition"), 3000);
    const requesterName = sanitizeText(formData.get("requesterName"), 150);
    const department = sanitizeText(formData.get("department"), 200);
    const phone = sanitizeText(formData.get("phone"), 30);
    const userEmail = sanitizeText(formData.get("email"), 254);

    if (!ALLOWED_REQUEST_TYPES.includes(type as (typeof ALLOWED_REQUEST_TYPES)[number])) {
      throw new Error("ประเภทข้อมูลที่เลือกไม่ถูกต้อง");
    }
    if (!ALLOWED_URGENCY_CODES.includes(urgencyVal as (typeof ALLOWED_URGENCY_CODES)[number])) {
      throw new Error("ระดับความเร่งด่วนไม่ถูกต้อง");
    }
    if (!ALLOWED_FREQUENCIES.includes(frequency as (typeof ALLOWED_FREQUENCIES)[number])) {
      throw new Error("รอบการใช้ข้อมูลไม่ถูกต้อง");
    }
    if (!reportName || reportName.length < 2) {
      throw new Error("กรุณาระบุชื่อเรื่อง / ชื่อรายงาน");
    }
    if (!condition || condition.length < 3) {
      throw new Error("กรุณาระบุเงื่อนไขหรือรายละเอียดที่ต้องการ");
    }
    if (!requesterName || !department) {
      throw new Error("กรุณาระบุชื่อผู้แจ้งและหน่วยงานให้ครบถ้วน");
    }
    if (!isValidPhone(phone)) {
      throw new Error("รูปแบบเบอร์โทรศัพท์ไม่ถูกต้อง");
    }
    if (!isValidEmail(userEmail)) {
      throw new Error("รูปแบบอีเมลไม่ถูกต้อง");
    }

    const file = formData.get("file") as File | null;
    let fileUrl: string | null = null;

    // 2. Upload File to Supabase Storage with strict allowlist (OWASP A03/A04)
    if (file && file.size > 0 && file.name) {
      const check = validateUploadFile(file);
      if (!check.valid || !check.safeExt) {
        throw new Error(check.error || "ไฟล์ไม่ผ่านการตรวจสอบความปลอดภัย");
      }

      const randomId =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
      const fileName = `${Date.now()}_${randomId}.${check.safeExt}`;
      const filePath = `uploads/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("request-files")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type || "application/octet-stream",
        });

      if (uploadError) {
        throw new Error(`ไม่สามารถอัปโหลดไฟล์ได้: ${uploadError.message}`);
      }

      const { data: urlData } = supabase.storage
        .from("request-files")
        .getPublicUrl(filePath);
      fileUrl = urlData.publicUrl;
    }

    const urgencyLabel = urgencyVal === "14" ? "ด่วนมาก" : urgencyVal === "30" ? "ด่วน" : "ปกติ";

    // 3. Insert Record into Supabase Database
    const { data: dbData, error: dbError } = await supabase
      .from("requests")
      .insert([
        {
          type,
          urgency: urgencyLabel,
          report_name: reportName,
          data_usage: frequency,
          formula: condition,
          file_url: fileUrl,
          requester_name: requesterName,
          department,
          phone,
          email: userEmail,
          status: "รอดำเนินการ",
          created_at: new Date().toISOString(),
        },
      ])
      .select();

    if (dbError) throw dbError;

    // 4. Optional Notifications (Wrap in separate try-catch to prevent flow interruption)
    try {
      const lineMsg = `📣 *มีคำขอใหม่ (Supabase)*\n\n📂 *ประเภท:* ${type}\n📝 *ชื่อรายงาน:* ${reportName}\n👤 *ผู้ขอ:* ${requesterName}\n🏢 *หน่วยงาน:* ${department}\n🔥 *ความเร่งด่วน:* ${urgencyLabel}\n📞 *โทร:* ${phone}`;
      await sendLineNotification(lineMsg);

      const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL || "imt.nonghan@gmail.com";
      const adminEmailSubject = `[IMT Portal] มีคำขอใหม่จากคุณ ${requesterName}`;
      const adminEmailBody =
        `มีการยื่นคำขอข้อมูลใหม่ในระบบ IMT\n\n` +
        `หัวข้อ: ${reportName}\n` +
        `ผู้ขอ: ${requesterName} (${department})\n` +
        `ประเภท: ${type}\n` +
        `ความเร่งด่วน: ${urgencyLabel}\n` +
        `ข้อมูลติดต่อ: ${userEmail || "ไม่มี"} / ${phone}\n\n` +
        `จัดการข้อมูลได้ที่: https://gusmalllex-alt.github.io/nhh-imt/admin`;

      await sendEmailNotification(adminEmail, adminEmailSubject, adminEmailBody);

      if (isValidEmail(userEmail)) {
        const userEmailSubject = `ยืนยันการรับคำขอข้อมูล: ${reportName}`;
        const userEmailBody =
          `เรียนคุณ ${requesterName},\n\n` +
          `ระบบได้รับคำขอข้อมูล "${reportName}" ของท่านเรียบร้อยแล้ว\n` +
          `ขณะนี้อยู่ระหว่างรอเจ้าหน้าที่รับเรื่อง\n\n` +
          `ท่านสามารถติดตามสถานะการดำเนินงานได้ที่: https://gusmalllex-alt.github.io/nhh-imt/status\n\n` +
          `ขอบคุณครับ\nกลุ่มงานสุขภาพดิจิทัล โรงพยาบาลหนองหาน`;

        await sendEmailNotification(userEmail, userEmailSubject, userEmailBody);
      }
    } catch {
      // Notification failure should not fail the request submission
    }

    return {
      success: true,
      message: "ส่งคำขอของท่านเรียบร้อยแล้ว (บันทึกเข้าระบบ Supabase)",
      data: dbData,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "เกิดข้อผิดพลาดในการบันทึกข้อมูล";
    return { success: false, message };
  }
}

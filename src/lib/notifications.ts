const GAS_URL = "https://script.google.com/macros/s/AKfycbxx9ZaF9iCFAq7jNJDA4FFNFKnQK5JLRHE21jgIxQP252YLSBubussoan60TbRmUNem/exec";
const REQUEST_TIMEOUT_MS = 8000;

async function postToBridge(payload: Record<string, unknown>) {
  if (!GAS_URL) return { success: false, message: "Notification bridge not configured" };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(GAS_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      return { success: false, message: `Bridge returned ${response.status}` };
    }

    const result = await response.json();
    return result;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown notification error";
    return { success: false, message };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Utility to send LINE notifications via the existing Google Apps Script bridge.
 * This is necessary because the LINE Messaging API does not support CORS from the browser.
 */
export async function sendLineNotification(message: string) {
  return postToBridge({
    action: "sendLineNotification",
    message: `${message}\n\n🌐 จัดการข้อมูล: https://gusmalllex-alt.github.io/nhh-imt/admin`,
  });
}

/**
 * Utility to send Email notifications via the GAS bridge.
 */
export async function sendEmailNotification(to: string, subject: string, body: string) {
  return postToBridge({
    action: "sendEmail",
    to,
    subject,
    body,
  });
}

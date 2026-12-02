// Supabase Edge Function: provider-auth
// Exchanges Health ID OAuth `code` -> Health ID access_token -> Provider ID access_token -> Provider Profile

const ALLOWED_HOSPITAL_CODE = "11018";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonRes(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function fetchWithTimeout(url: string, init: RequestInit, ms = 10000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { code, env = "prd", redirect_uri } = await req.json();
    if (!code || !redirect_uri) {
      return jsonRes({ success: false, message: "Missing authorization code or redirect_uri" }, 400);
    }

    const isUat = env === "uat";
    const healthIdUrl = isUat ? "https://uat-moph.id.th" : "https://moph.id.th";
    const providerUrl = isUat ? "https://uat-provider.id.th" : "https://provider.id.th";

    const healthClientId = Deno.env.get(isUat ? "HEALTH_ID_CLIENT_ID_UAT" : "HEALTH_ID_CLIENT_ID_PRD");
    const healthSecret = Deno.env.get(isUat ? "HEALTH_ID_SECRET_UAT" : "HEALTH_ID_SECRET_PRD");
    const providerClientId = Deno.env.get(isUat ? "PROVIDER_ID_CLIENT_ID_UAT" : "PROVIDER_ID_CLIENT_ID_PRD");
    const providerSecret = Deno.env.get(isUat ? "PROVIDER_ID_SECRET_UAT" : "PROVIDER_ID_SECRET_PRD");

    if (!healthClientId || !healthSecret || !providerClientId || !providerSecret) {
      return jsonRes({ success: false, message: "Provider OAuth secrets not configured on server" }, 500);
    }

    // Step 1: Exchange code for Health ID access_token
    console.log("Step 1: Requesting Health ID token");
    let healthTokenRes: Response;
    try {
      healthTokenRes = await fetchWithTimeout(`${healthIdUrl}/api/v1/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri,
          client_id: healthClientId,
          client_secret: healthSecret,
        }),
      });
    } catch (e) {
      console.error("Step 1 timeout/error:", e);
      return jsonRes({ success: false, message: "เชื่อมต่อ Health ID (moph.id.th) ไม่สำเร็จหรือใช้เวลานานเกินไป" }, 504);
    }

    const healthTokenJson = await healthTokenRes.json().catch(() => null);
    const healthAccessToken = healthTokenJson?.data?.access_token;
    if (!healthTokenRes.ok || !healthAccessToken) {
      console.error("Step 1 failed:", healthTokenRes.status, healthTokenJson);
      return jsonRes(
        { success: false, message: healthTokenJson?.message || `แลก Health ID Token ไม่สำเร็จ (HTTP ${healthTokenRes.status})` },
        401
      );
    }

    // Step 2: Exchange Health ID access_token for Provider ID access_token
    console.log("Step 2: Requesting Provider ID token");
    let providerTokenRes: Response;
    try {
      providerTokenRes = await fetchWithTimeout(`${providerUrl}/api/v1/services/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: providerClientId,
          secret_key: providerSecret,
          token_by: "Health ID",
          token: healthAccessToken,
        }),
      });
    } catch (e) {
      console.error("Step 2 timeout/error:", e);
      return jsonRes({ success: false, message: "เชื่อมต่อ Provider ID (provider.id.th) ไม่สำเร็จหรือใช้เวลานานเกินไป" }, 504);
    }

    const providerTokenJson = await providerTokenRes.json().catch(() => null);
    const providerAccessToken = providerTokenJson?.data?.access_token;
    if (!providerTokenRes.ok || !providerAccessToken) {
      console.error("Step 2 failed:", providerTokenRes.status, providerTokenJson);
      return jsonRes(
        {
          success: false,
          message: providerTokenJson?.message_th || providerTokenJson?.message || "ไม่พบข้อมูล Provider ID ของผู้ใช้งานนี้",
        },
        401
      );
    }

    // Step 3: Fetch Provider Profile & verify organization (hcode 11018)
    console.log("Step 3: Fetching Provider profile");
    let profileRes: Response;
    try {
      profileRes = await fetchWithTimeout(`${providerUrl}/api/v1/services/profile?position_type=1`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${providerAccessToken}`,
          "client-id": providerClientId,
          "secret-key": providerSecret,
        },
      });
    } catch (e) {
      console.error("Step 3 timeout/error:", e);
      return jsonRes({ success: false, message: "ดึงข้อมูลโปรไฟล์จาก Provider ID ไม่สำเร็จหรือใช้เวลานานเกินไป" }, 504);
    }

    const profileJson = await profileRes.json().catch(() => null);
    const p = profileJson?.data;
    if (!profileRes.ok || !p) {
      console.error("Step 3 failed:", profileRes.status, profileJson);
      return jsonRes({ success: false, message: "ไม่สามารถดึงข้อมูลโปรไฟล์ Provider ID ได้" }, 401);
    }

    const orgs: Array<{ hcode?: string | number; hname_th?: string }> = Array.isArray(p.organization)
      ? p.organization
      : [];
    const matchedOrg = orgs.find(
      (o) => String(o.hcode ?? "").trim() === ALLOWED_HOSPITAL_CODE
    );

    if (!matchedOrg) {
      return jsonRes(
        {
          success: false,
          message: `บัญชี Provider ID นี้ไม่ได้สังกัดโรงพยาบาลหนองหาน (${ALLOWED_HOSPITAL_CODE})`,
        },
        403
      );
    }

    return jsonRes({
      success: true,
      profile: {
        provider_id: p.provider_id,
        account_id: p.account_id,
        name_th: p.name_th || `${p.firstname_th || ""} ${p.lastname_th || ""}`.trim(),
        name_eng: p.name_eng,
        position_type: p.position_type || "บุคลากรทางการแพทย์",
        hcode: String(matchedOrg.hcode || ALLOWED_HOSPITAL_CODE).trim(),
        hname_th: matchedOrg.hname_th || "โรงพยาบาลหนองหาน",
        env,
        authenticated_at: new Date().toISOString(),
        expires_at: Date.now() + 8 * 60 * 60 * 1000,
      },
    });
  } catch (err) {
    console.error("Unexpected error:", err);
    return jsonRes({ success: false, message: "Internal Server Error" }, 500);
  }
});

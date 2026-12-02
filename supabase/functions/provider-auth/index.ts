// Supabase Edge Function: provider-auth
// Exchanges Health ID OAuth `code` -> Health ID access_token -> Provider ID access_token -> Provider Profile
// Deploy with: supabase functions deploy provider-auth
// Set secrets in Supabase Dashboard or CLI (NEVER commit secrets to Git):
//   supabase secrets set HEALTH_ID_CLIENT_ID_PRD=... HEALTH_ID_SECRET_PRD=...
//   supabase secrets set PROVIDER_ID_CLIENT_ID_PRD=... PROVIDER_ID_SECRET_PRD=...
//   supabase secrets set HEALTH_ID_CLIENT_ID_UAT=... HEALTH_ID_SECRET_UAT=...
//   supabase secrets set PROVIDER_ID_CLIENT_ID_UAT=... PROVIDER_ID_SECRET_UAT=...

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const ALLOWED_HOSPITAL_CODE = "11018";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { code, env = "prd", redirect_uri } = await req.json();
    if (!code || !redirect_uri) {
      return new Response(
        JSON.stringify({ success: false, message: "Missing authorization code or redirect_uri" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const isUat = env === "uat";
    const healthIdUrl = isUat ? "https://uat-moph.id.th" : "https://moph.id.th";
    const providerUrl = isUat ? "https://uat-provider.id.th" : "https://provider.id.th";

    const healthClientId = Deno.env.get(isUat ? "HEALTH_ID_CLIENT_ID_UAT" : "HEALTH_ID_CLIENT_ID_PRD");
    const healthSecret = Deno.env.get(isUat ? "HEALTH_ID_SECRET_UAT" : "HEALTH_ID_SECRET_PRD");
    const providerClientId = Deno.env.get(isUat ? "PROVIDER_ID_CLIENT_ID_UAT" : "PROVIDER_ID_CLIENT_ID_PRD");
    const providerSecret = Deno.env.get(isUat ? "PROVIDER_ID_SECRET_UAT" : "PROVIDER_ID_SECRET_PRD");

    if (!healthClientId || !healthSecret || !providerClientId || !providerSecret) {
      return new Response(
        JSON.stringify({ success: false, message: "Provider OAuth secrets not configured on server" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Step 1: Exchange code for Health ID access_token
    const healthTokenRes = await fetch(`${healthIdUrl}/api/v1/token`, {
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

    const healthTokenJson = await healthTokenRes.json();
    const healthAccessToken = healthTokenJson?.data?.access_token;
    if (!healthTokenRes.ok || !healthAccessToken) {
      return new Response(
        JSON.stringify({ success: false, message: "แลก Health ID Token ไม่สำเร็จ" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Step 2: Exchange Health ID access_token for Provider ID access_token
    const providerTokenRes = await fetch(`${providerUrl}/api/v1/services/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: providerClientId,
        secret_key: providerSecret,
        token_by: "Health ID",
        token: healthAccessToken,
      }),
    });

    const providerTokenJson = await providerTokenRes.json();
    const providerAccessToken = providerTokenJson?.data?.access_token;
    if (!providerTokenRes.ok || !providerAccessToken) {
      return new Response(
        JSON.stringify({
          success: false,
          message: providerTokenJson?.message_th || "ไม่พบข้อมูล Provider ID ของผู้ใช้งานนี้",
        }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Step 3: Fetch Provider Profile & verify organization (hcode 11018)
    const profileRes = await fetch(`${providerUrl}/api/v1/services/profile?position_type=1`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${providerAccessToken}`,
        "client-id": providerClientId,
        "secret-key": providerSecret,
      },
    });

    const profileJson = await profileRes.json();
    const p = profileJson?.data;
    if (!profileRes.ok || !p) {
      return new Response(
        JSON.stringify({ success: false, message: "ไม่สามารถดึงข้อมูลโปรไฟล์ Provider ID ได้" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const orgs: Array<{ hcode?: string | number; hname_th?: string }> = Array.isArray(p.organization)
      ? p.organization
      : [];
    const matchedOrg = orgs.find(
      (o) => String(o.hcode ?? "").trim() === ALLOWED_HOSPITAL_CODE
    );

    if (!matchedOrg) {
      return new Response(
        JSON.stringify({
          success: false,
          message: `บัญชี Provider ID นี้ไม่ได้สังกัดโรงพยาบาลหนองหาน (${ALLOWED_HOSPITAL_CODE})`,
        }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        profile: {
          provider_id: p.provider_id,
          account_id: p.account_id,
          name_th: p.name_th || `${p.firstname_th || ""} ${p.lastname_th || ""}`.trim(),
          name_eng: p.name_eng,
          position_type: matchedOrg ? (p.position_type || "บุคลากรทางการแพทย์") : undefined,
          hcode: matchedOrg.hcode || ALLOWED_HOSPITAL_CODE,
          hname_th: matchedOrg.hname_th || "โรงพยาบาลหนองหาน",
          env,
          authenticated_at: new Date().toISOString(),
          expires_at: Date.now() + 8 * 60 * 60 * 1000, // 8 hours
        },
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch {
    return new Response(
      JSON.stringify({ success: false, message: "Internal Server Error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

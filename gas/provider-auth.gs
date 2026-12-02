/**
 * Standalone Google Apps Script — Provider ID OAuth Handler for nhh-imt
 * (แยกโปรเจกต์ GAS ต่างหาก ไม่กระทบ GAS แจ้งเตือนตัวเดิม)
 *
 * วิธีติดตั้ง:
 * 1. สร้างโปรเจกต์ใหม่ที่ https://script.google.com (New project)
 * 2. ลบโค้ดเดิมออกทั้งหมด แล้ววางโค้ดนี้ลงใน Code.gs
 * 3. ไปที่ Project Settings (รูปเฟือง) -> Script Properties แล้วเพิ่ม 4 ค่า:
 *    - HEALTH_ID_PRD_CLIENT_ID  = 0196a539-4617-78c8-8de0-b9d216c947e4
 *    - HEALTH_ID_PRD_SECRET_KEY = <Secret Key ของ Health ID PRD>
 *    - PROVIDER_PRD_CLIENT_ID   = f4fc7897-b327-4d07-be9f-e3add9483802
 *    - PROVIDER_PRD_SECRET_KEY  = <Secret Key ของ Provider ID PRD>
 * 4. กด Deploy -> New deployment -> Type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. นำ Web app URL ที่ได้ไปใส่ใน GitHub Secrets ชื่อ NEXT_PUBLIC_PROVIDER_GAS_URL
 */

var ALLOWED_HCODE = "11018";

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return jsonOut_({
    status: "ok",
    service: "nhh-imt-provider-auth",
    allowed_hcode: ALLOWED_HCODE
  });
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    var data = JSON.parse(raw);

    if (data && data.action === "providerIdLogin") {
      return jsonOut_(providerIdLogin(data));
    }

    return jsonOut_({ status: "error", message: "Unsupported action" });
  } catch (err) {
    return jsonOut_({ status: "error", message: "Invalid request: " + err.message });
  }
}

function getProviderConfig_() {
  var props = PropertiesService.getScriptProperties();
  return {
    healthIdUrl: "https://moph.id.th",
    providerUrl: "https://provider.id.th",
    healthClientId: (props.getProperty("HEALTH_ID_PRD_CLIENT_ID") || "0196a539-4617-78c8-8de0-b9d216c947e4").trim(),
    healthSecretKey: (props.getProperty("HEALTH_ID_PRD_SECRET_KEY") || "").trim(),
    providerClientId: (props.getProperty("PROVIDER_PRD_CLIENT_ID") || "f4fc7897-b327-4d07-be9f-e3add9483802").trim(),
    providerSecretKey: (props.getProperty("PROVIDER_PRD_SECRET_KEY") || "").trim()
  };
}

function providerIdLogin(data) {
  try {
    var code = data && data.code ? String(data.code).trim() : "";
    var redirectUri = data && data.redirect_uri ? String(data.redirect_uri).trim() : "";

    if (!code || !redirectUri) {
      return { status: "error", message: "ข้อมูล OAuth (code หรือ redirect_uri) ไม่ครบถ้วน" };
    }

    var cfg = getProviderConfig_();
    if (!cfg.healthSecretKey || !cfg.providerSecretKey) {
      return {
        status: "error",
        message: "ยังไม่ได้ตั้งค่า Secret Key ใน Script Properties ของ Google Apps Script"
      };
    }

    // Step 1: Exchange authorization code for Health ID access_token
    var formBody = [
      "grant_type=" + encodeURIComponent("authorization_code"),
      "code=" + encodeURIComponent(code),
      "redirect_uri=" + encodeURIComponent(redirectUri),
      "client_id=" + encodeURIComponent(cfg.healthClientId),
      "client_secret=" + encodeURIComponent(cfg.healthSecretKey)
    ].join("&");

    var healthTokenRes = UrlFetchApp.fetch(cfg.healthIdUrl + "/api/v1/token", {
      method: "post",
      contentType: "application/x-www-form-urlencoded",
      payload: formBody,
      muteHttpExceptions: true
    });

    var healthStatus = healthTokenRes.getResponseCode();
    var healthJson = JSON.parse(healthTokenRes.getContentText() || "{}");
    var healthAccessToken = (healthJson.data && healthJson.data.access_token) || healthJson.access_token;

    if (healthStatus !== 200 || !healthAccessToken) {
      var detail = healthJson.message_th || healthJson.error_description || healthJson.message || ("HTTP " + healthStatus);
      return { status: "error", message: "ยืนยันตัวตนไม่สำเร็จ: " + detail };
    }

    // Step 2: Exchange access_token for Provider ID access_token
    var providerTokenRes = UrlFetchApp.fetch(cfg.providerUrl + "/api/v1/services/token", {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify({
        client_id: cfg.providerClientId,
        secret_key: cfg.providerSecretKey,
        token_by: "Health ID",
        token: healthAccessToken
      }),
      muteHttpExceptions: true
    });

    var providerTokenStatus = providerTokenRes.getResponseCode();
    var providerTokenJson = JSON.parse(providerTokenRes.getContentText() || "{}");
    var providerAccessToken =
      (providerTokenJson.data && providerTokenJson.data.access_token) || providerTokenJson.access_token;

    if (providerTokenStatus !== 200 || !providerAccessToken) {
      return {
        status: "error",
        message: providerTokenJson.message_th || providerTokenJson.message || "ไม่พบข้อมูล Provider ID ของบัญชีนี้"
      };
    }

    // Step 3: Fetch Provider Profile & enforce hcode === "11018"
    var profileRes = UrlFetchApp.fetch(
      cfg.providerUrl + "/api/v1/services/profile?moph_idp_permission=1&position_type=1",
      {
        method: "get",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + providerAccessToken,
          "client-id": cfg.providerClientId,
          "secret-key": cfg.providerSecretKey
        },
        muteHttpExceptions: true
      }
    );

    var profileStatus = profileRes.getResponseCode();
    var profileJson = JSON.parse(profileRes.getContentText() || "{}");
    var p = profileJson.data;

    if (profileStatus !== 200 || !p) {
      return { status: "error", message: "ไม่สามารถดึงข้อมูลโปรไฟล์จาก Provider ID ได้" };
    }

    var organizations = Array.isArray(p.organization) ? p.organization : [];
    var matchedOrg = null;
    for (var i = 0; i < organizations.length; i++) {
      if (String(organizations[i].hcode || "").trim() === ALLOWED_HCODE) {
        matchedOrg = organizations[i];
        break;
      }
    }

    if (!matchedOrg) {
      return {
        status: "error",
        message: "เฉพาะเจ้าหน้าที่โรงพยาบาลหนองหาน (รหัสหน่วยบริการ 11018) เท่านั้นที่สามารถเข้าสู่ระบบได้"
      };
    }

    var providerId = String(p.provider_id || p.account_id || "").trim();
    var displayName = String(
      p.name_th || ((p.firstname_th || "") + " " + (p.lastname_th || "")).trim() || providerId
    ).trim();

    return {
      status: "success",
      profile: {
        provider_id: providerId,
        account_id: String(p.account_id || ""),
        name_th: displayName,
        name_eng: p.name_eng || "",
        position_type: p.position_type || "บุคลากรทางการแพทย์",
        hcode: ALLOWED_HCODE,
        hname_th: matchedOrg.hname_th || "โรงพยาบาลหนองหาน",
        authenticated_at: new Date().toISOString(),
        expires_at: new Date().getTime() + 8 * 60 * 60 * 1000
      }
    };
  } catch (err) {
    return { status: "error", message: "เกิดข้อผิดพลาดฝั่ง GAS: " + err.message };
  }
}

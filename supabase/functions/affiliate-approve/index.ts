import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
const APP_URL = "https://maqboolahmed241.github.io/libaas-e-rahat-store/affiliate.html";
const CORS = {
  "Access-Control-Allow-Origin": "https://maqboolahmed241.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
function response(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: CORS });
}
async function makeReferralCode(admin: any): Promise<string> {
  for (let attempt = 0; attempt < 30; attempt++) {
    const bytes = new Uint32Array(1);
    crypto.getRandomValues(bytes);
    const code = "LR" + String(bytes[0] % 100000000).padStart(8, "0");
    const { data, error } = await admin.from("affiliate_partners").select("user_id").eq("referral_code", code).maybeSingle();
    if (error) throw new Error("Referral code check failed: " + error.message);
    if (!data) return code;
  }
  throw new Error("Could not allocate a unique referral code. Please retry.");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return response(405, { error: "Method not allowed" });
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return response(401, { error: "Admin session required" });
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return response(500, { error: "Supabase server configuration missing" });
    // Validate the caller's JWT with an explicit Authorization header.
    // The service key is an API key (not a user JWT) and must never be used
    // as the bearer token for /auth/v1/user.
    const authResponse = await fetch(`${url}/auth/v1/user`, {
      method: "GET",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${token}`,
      },
    });
    const authUser = authResponse.ok ? await authResponse.json() : null;
    if (!authResponse.ok || !authUser?.id) return response(401, { error: "Invalid admin session" });
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: adminRow, error: roleError } = await admin.from("store_admins").select("role").eq("user_id", authUser.id).maybeSingle();
    if (roleError || !["owner", "admin"].includes(String(adminRow?.role || "").toLowerCase())) return response(403, { error: "Not authorized" });

    const body = await req.json();
    const action = String(body.action || "");
    const recordId = String(body.record_id || "");
    let userId = "";
    let phone = "";
    let fullName = "";

    if (action === "partner_link") {
      const { data: partner, error } = await admin.from("affiliate_partners").select("user_id,full_name,phone,status").eq("user_id", recordId).maybeSingle();
      if (error || !partner || partner.status !== "approved") return response(404, { error: "Approved partner not found" });
      userId = partner.user_id; phone = partner.phone; fullName = partner.full_name;
    } else if (action === "approve_application" || action === "resend_application") {
      const { data: found, error } = await admin.from("affiliate_applications").select("*").eq("id", recordId).maybeSingle();
      if (error || !found) return response(404, { error: "Application not found" });
      phone = found.phone; fullName = found.full_name;

      if (action === "resend_application") {
        if (found.status !== "approved" || !found.partner_user_id) return response(409, { error: "Application is not an approved partner yet" });
        userId = found.partner_user_id;
      } else {
        const { data: claimed, error: claimError } = await admin.from("affiliate_applications")
          .update({ status: "processing" }).eq("id", recordId).eq("status", "pending").select("*").maybeSingle();
        if (claimError || !claimed) return response(409, { error: "یہ درخواست پہلے ہی زیرِ کارروائی ہے یا اس کی منظوری ہو چکی ہے" });
        const internalEmail = "affiliate-" + claimed.id.replace(/-/g, "") + "@partners.libaas.invalid";
        const created = await admin.auth.admin.createUser({
          email: internalEmail,
          password: crypto.randomUUID(), // 36 chars; Supabase Auth bcrypt limit is 72 bytes.
          email_confirm: true,
          user_metadata: { affiliate_application_id: claimed.id, login_method: "one_time_magic_link" },
        });
        if (created.error || !created.data.user) {
          await admin.from("affiliate_applications").update({ status: "pending" }).eq("id", recordId).eq("status", "processing");
          return response(500, { error: "Could not create partner identity: " + (created.error?.message || "unknown error") });
        }
        userId = created.data.user.id;
        const { error: insertError } = await admin.from("affiliate_partners").insert({
          user_id: userId, full_name: claimed.full_name, phone: claimed.phone, referral_code: await makeReferralCode(admin),
          payout_method: claimed.payout_method, payout_account_name: claimed.payout_account_name,
          payout_account_number: claimed.payout_account_number, status: "pending",
        });
        if (insertError) {
          await admin.auth.admin.deleteUser(userId);
          await admin.from("affiliate_applications").update({ status: "pending" }).eq("id", recordId).eq("status", "processing");
          return response(500, { error: "Could not create partner profile: " + insertError.message });
        }
        const { error: approvePartnerError } = await admin.from("affiliate_partners").update({
          status: "approved", reviewed_at: new Date().toISOString(), reviewed_by: authUser.id,
        }).eq("user_id", userId);
        if (approvePartnerError) {
          await admin.from("affiliate_partners").delete().eq("user_id", userId);
          await admin.auth.admin.deleteUser(userId);
          await admin.from("affiliate_applications").update({ status: "pending" }).eq("id", recordId).eq("status", "processing");
          return response(500, { error: "Could not approve partner profile: " + approvePartnerError.message });
        }
        const { error: approveAppError } = await admin.from("affiliate_applications").update({
          status: "approved", partner_user_id: userId, reviewed_at: new Date().toISOString(), reviewed_by: authUser.id,
        }).eq("id", recordId).eq("status", "processing");
        if (approveAppError) {
          await admin.from("affiliate_partners").delete().eq("user_id", userId);
          await admin.auth.admin.deleteUser(userId);
          await admin.from("affiliate_applications").update({ status: "pending", partner_user_id: null, reviewed_at: null, reviewed_by: null }).eq("id", recordId).eq("status", "processing");
          return response(500, { error: "Could not save application approval: " + approveAppError.message });
        }
      }
    } else {
      return response(400, { error: "Unknown action" });
    }

    const { data: userData, error: userError } = await admin.auth.admin.getUserById(userId);
    if (userError || !userData.user?.email) return response(500, { error: "Partner login identity not found" });
    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: "magiclink", email: userData.user.email,
    });
    const tokenHash = linkData?.properties?.hashed_token;
    if (linkError || !tokenHash) return response(500, { error: "Could not create one-time dashboard token: " + (linkError?.message || "Supabase did not return a token hash") });
    // The page verifies this token directly with supabase.auth.verifyOtp().
    // This avoids the intermediate GoTrue action_link redirect that failed on mobile.
    const loginUrl = new URL(APP_URL);
    loginUrl.searchParams.set("token_hash", tokenHash);
    loginUrl.searchParams.set("type", "magiclink");
    return response(200, { login_url: loginUrl.toString(), phone, full_name: fullName });
  } catch (error) {
    return response(500, { error: error instanceof Error ? error.message : "Unexpected server error" });
  }
});
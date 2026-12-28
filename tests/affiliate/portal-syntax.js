if(!window.supabase||typeof window.supabase.createClient!=="function"){const m=document.getElementById("authMsg");if(m){m.textContent="Supabase لائبریری لوڈ نہیں ہوئی۔ انٹرنیٹ کنکشن چیک کرکے صفحہ دوبارہ کھولیں۔";m.className="bad";}throw new Error("Supabase JavaScript SDK failed to load");}
const SB_URL="https://snkojsagkwbierzrkrvv.supabase.co";
const SB_KEY="sb_publishable_OnzZ10TSRu8t0eGJLkqkAQ_58dn-3Xu";
const db=window.supabase.createClient(SB_URL,SB_KEY);
let currentUser=null, partner=null, isAdmin=false;
const $=id=>document.getElementById(id);
const money=n=>"PKR "+Number(n||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2});
function show(id,on=true){$(id).classList.toggle("hidden",!on)}
function msg(id,text,bad=false){$(id).textContent=text;$(id).className=bad?"bad":"ok"}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function setAuthMessage(t,b=false){msg("authMsg",t,b)}
async function signup(){const email=$("email").value.trim(),password=$("password").value;if(!email||password.length<8)return setAuthMessage("درست ای میل اور کم از کم 8 حروف کا پاس ورڈ درج کریں۔",true);$("signupBtn").disabled=true;try{const r=await db.auth.signUp({email,password,options:{emailRedirectTo:location.href.split("#")[0]}});if(r.error)throw r.error;if(r.data.session){currentUser=r.data.user;await loadUser()}else setAuthMessage("اکاؤنٹ بن گیا ہے۔ ای میل میں تصدیقی لنک کھولیں، پھر لاگ اِن کریں۔")}catch(e){setAuthMessage("اکاؤنٹ نہیں بن سکا: "+e.message,true)}finally{$("signupBtn").disabled=false}}
async function login(){const email=$("email").value.trim(),password=$("password").value;if(!email||!password)return setAuthMessage("ای میل اور پاس ورڈ درج کریں۔",true);$("loginBtn").disabled=true;try{const r=await db.auth.signInWithPassword({email,password});if(r.error)throw r.error;currentUser=r.data.user;await loadUser()}catch(e){setAuthMessage("لاگ اِن نہیں ہو سکا: "+e.message,true)}finally{$("loginBtn").disabled=false}}
let loadUserTask=null,loadUserTaskId=null;
async function loadUser(){
 if(!currentUser)return;
 const uid=currentUser.id;
 if(loadUserTask&&loadUserTaskId===uid)return loadUserTask;
 loadUserTaskId=uid;
 loadUserTask=(async()=>{
  ["applyCard","pendingCard","rejectedCard","partnerArea","adminArea"].forEach(id=>show(id,false));
  show("authCard",false);show("intro",false);show("signedCard",true);
  $("signedEmail").textContent=currentUser.email||"";
  const admin=await db.from("store_admins").select("user_id,role").eq("user_id",currentUser.id).maybeSingle();
  isAdmin=!!admin.data&&["owner","admin"].includes(String(admin.data.role||"").toLowerCase());
  if(admin.error)console.warn("Admin role check",admin.error.message);
  show("adminArea",isAdmin);
  const p=await db.from("affiliate_partners").select("*").eq("user_id",currentUser.id).maybeSingle();
  if(p.error){console.error("Affiliate profile load failed:",p.error);msg("authMsg","Affiliate ڈیٹا لوڈ نہیں ہوا۔ دوبارہ کوشش کریں۔",true);return}
  partner=p.data;
  if(isAdmin)await loadAdmin();
  if(!partner){show("applyCard",true);return}
  if(partner.status==="pending"){show("pendingCard",true);return}
  if(partner.status==="rejected"||partner.status==="suspended"){
   show("rejectedCard",true);
   $("rejectedText").textContent=partner.status==="rejected"?"آپ کی درخواست منظور نہیں ہوئی۔ مزید معلومات کے لیے اسٹور سے رابطہ کریں۔":"آپ کا پارٹنر اکاؤنٹ عارضی طور پر معطل ہے۔";
   return;
  }
  if(partner.status==="approved"){show("partnerArea",true);await loadPartner();}
 })();
 try{return await loadUserTask;}
 finally{loadUserTask=null;loadUserTaskId=null;}
}
async function apply(){if(!currentUser)return;const data={user_id:currentUser.id,full_name:$("fullName").value.trim(),phone:$("phone").value.trim(),payout_method:$("payoutMethod").value,payout_account_name:$("accountName").value.trim(),payout_account_number:$("accountNumber").value.trim(),status:"pending"};if(data.full_name.length<2||data.phone.replace(/\D/g,"").length<10||data.payout_account_name.length<2||data.payout_account_number.length<5)return msg("applyMsg","براہ کرم تمام معلومات درست درج کریں۔",true);$("applyBtn").disabled=true;try{const r=await db.from("affiliate_partners").insert(data).select().single();if(r.error)throw r.error;partner=r.data;show("applyCard",false);show("pendingCard",true)}catch(e){msg("applyMsg","درخواست جمع نہیں ہو سکی: "+e.message,true)}finally{$("applyBtn").disabled=false}}
async function loadPartner(){const [comm,payouts,settings]=await Promise.all([db.from("affiliate_commissions").select("*").eq("partner_id",currentUser.id).order("created_at",{ascending:false}),db.from("affiliate_payout_requests").select("*").eq("partner_id",currentUser.id).order("requested_at",{ascending:false}),db.from("affiliate_settings").select("commission_rate,attribution_days").eq("id",1).maybeSingle()]);
if(comm.error||payouts.error){console.warn(comm.error||payouts.error);return}
const eligible=comm.data.filter(c=>["available","paid"].includes(c.status));
const deliveredSales=eligible.reduce((a,c)=>a+Number(c.sale_amount_pkr||0),0);$("sales").textContent=money(deliveredSales);
const total=eligible.reduce((a,c)=>a+Number(c.commission_amount_pkr||0),0),available=comm.data.filter(c=>c.status==="available").reduce((a,c)=>a+Math.max(0,Number(c.commission_amount_pkr||0)-Number(c.amount_paid_pkr||0)),0),paid=comm.data.reduce((a,c)=>a+Number(c.amount_paid_pkr||0),0),reserved=payouts.data.filter(p=>["pending","approved"].includes(p.status)).reduce((a,p)=>a+Number(p.amount_pkr||0),0);
$("commission").textContent=money(total);$("available").textContent=money(Math.max(0,available-reserved));$("reserved").textContent=money(reserved);$("paid").textContent=money(paid);
const link=location.origin+location.pathname.replace(/affiliate\.html$/,"")+"?ref="+encodeURIComponent(partner.referral_code);$("refLink").textContent=link;$("withdrawAmount").value=Math.max(0,available-reserved).toFixed(2);$("withdrawName").value=partner.payout_account_name;$("withdrawAccount").value=partner.payout_account_number;$("withdrawMethod").value=partner.payout_method;
$("commissionList").innerHTML=comm.data.length?comm.data.map(c=>'<div class="item"><b>'+escapeHtml(c.order_no)+'</b> — '+money(c.commission_amount_pkr)+' <span class="pill">'+escapeHtml(c.status)+'</span><br><small>سیل: '+money(c.sale_amount_pkr)+' • '+new Date(c.created_at).toLocaleDateString("ur-PK")+'</small></div>').join(""):"ابھی کوئی کمیشن ریکارڈ موجود نہیں۔";
$("payoutList").innerHTML=payouts.data.length?payouts.data.map(p=>'<div class="item">'+money(p.amount_pkr)+' <span class="pill">'+escapeHtml(p.status)+'</span><br><small>'+escapeHtml(p.payout_method)+' • '+new Date(p.requested_at).toLocaleDateString("ur-PK")+'</small></div>').join(""):"ابھی کوئی ادائیگی درخواست نہیں۔";
if(isAdmin)await loadAdmin();}
async function withdraw(){const amount=Number($("withdrawAmount").value),method=$("withdrawMethod").value,name=$("withdrawName").value.trim(),account=$("withdrawAccount").value.trim();$("withdrawBtn").disabled=true;try{const r=await db.rpc("request_affiliate_payout",{requested_amount:amount,requested_method:method,requested_account_name:name,requested_account_number:account});if(r.error)throw r.error;msg("withdrawMsg","درخواست جمع ہوگئی۔ ایڈمن تصدیق کرے گا۔");await loadPartner()}catch(e){msg("withdrawMsg","درخواست نہیں بھیجی جا سکی: "+e.message,true)}finally{$("withdrawBtn").disabled=false}}
async function loadAdmin(){const [partners,payouts,settings,commissions]=await Promise.all([db.from("affiliate_partners").select("*").order("created_at",{ascending:false}),db.from("affiliate_payout_requests").select("*").order("requested_at",{ascending:false}),db.from("affiliate_settings").select("*").eq("id",1).maybeSingle(),db.from("affiliate_commissions").select("sale_amount_pkr,commission_amount_pkr,amount_paid_pkr,status")]);if(partners.error||payouts.error||commissions.error){$("adminPartners").textContent="ایڈمن ریکارڈ لوڈ نہیں ہو سکے۔";return}
const rows=commissions.data,eligible=rows.filter(c=>["available","paid"].includes(c.status));$("adminSales").textContent=money(eligible.reduce((a,c)=>a+Number(c.sale_amount_pkr||0),0));$("adminCommission").textContent=money(eligible.reduce((a,c)=>a+Number(c.commission_amount_pkr||0),0));$("adminPaid").textContent=money(rows.reduce((a,c)=>a+Number(c.amount_paid_pkr||0),0));
$("rateInput").value=settings.data?.commission_rate??5;
$("adminPartners").innerHTML=partners.data.length?partners.data.map(p=>'<div class="item"><b>'+escapeHtml(p.full_name)+'</b> <span class="pill">'+escapeHtml(p.status)+'</span><br><small>'+escapeHtml(p.phone)+' • '+escapeHtml(p.payout_method)+' • '+escapeHtml(p.payout_account_number)+' • '+escapeHtml(p.referral_code)+'</small><div class="row">'+(p.status!=="approved"?'<button class="gold" onclick="reviewPartner(\''+p.user_id+'\',\'approved\')">منظور کریں</button>':'')+(p.status!=="rejected"?'<button class="light" onclick="reviewPartner(\''+p.user_id+'\',\'rejected\')">مسترد</button>':'')+(p.status!=="suspended"?'<button class="danger" onclick="reviewPartner(\''+p.user_id+'\',\'suspended\')">معطل</button>':'')+'</div></div>').join(""):"کوئی پارٹنر درخواست موجود نہیں۔";
$("adminPayouts").innerHTML=payouts.data.length?payouts.data.map(p=>'<div class="item"><b>'+money(p.amount_pkr)+'</b> <span class="pill">'+escapeHtml(p.status)+'</span><br><small>'+escapeHtml(p.payout_method)+' • '+escapeHtml(p.account_name)+' • '+escapeHtml(p.account_number)+'</small><div class="row">'+(p.status==="pending"?'<button class="gold" onclick="markPayout(\''+p.id+'\',\'approved\')">منظور</button><button class="light" onclick="markPayout(\''+p.id+'\',\'rejected\')">مسترد</button>':'')+(p.status==="approved"?'<button class="gold" onclick="markPayout(\''+p.id+'\',\'paid\')">ادا کر دیا</button>':'')+'</div></div>').join(""):"کوئی ادائیگی درخواست موجود نہیں۔";}
async function reviewPartner(id,status){if(!confirm("کیا آپ پارٹنر کی حالت "+status+" کرنا چاہتے ہیں؟"))return;const r=await db.from("affiliate_partners").update({status,reviewed_at:new Date().toISOString(),reviewed_by:currentUser.id}).eq("user_id",id);if(r.error)return alert(r.error.message);await loadAdmin()}
async function markPayout(id,status){if(!confirm("کیا ادائیگی کی حالت "+status+" کرنی ہے؟ 'ادا کر دیا' صرف رقم حقیقتاً بھیجنے کے بعد منتخب کریں۔"))return;const r=await db.from("affiliate_payout_requests").update({status,processed_at:new Date().toISOString(),processed_by:currentUser.id}).eq("id",id);if(r.error)return alert(r.error.message);await loadAdmin()}
async function saveRate(){const rate=Number($("rateInput").value);if(!Number.isFinite(rate)||rate<0||rate>50)return msg("rateMsg","شرح 0 سے 50 کے درمیان ہونی چاہیے۔",true);const r=await db.from("affiliate_settings").update({commission_rate:rate,updated_at:new Date().toISOString(),updated_by:currentUser.id}).eq("id",1);if(r.error)return msg("rateMsg",r.error.message,true);msg("rateMsg","نئی شرح محفوظ ہوگئی۔ یہ صرف نئے ڈیلیور ہونے والے آرڈرز پر لاگو ہوگی۔")}
$("signupBtn").onclick=signup;$("loginBtn").onclick=login;$("applyBtn").onclick=apply;$("withdrawBtn").onclick=withdraw;$("refreshAdmin").onclick=loadAdmin;$("saveRate").onclick=saveRate;
$("copyLink").onclick=()=>navigator.clipboard.writeText($("refLink").textContent).then(()=>alert("ریفرل لنک کاپی ہوگیا۔")).catch(()=>alert("لنک کو منتخب کرکے کاپی کریں۔"));
$("shareLink").onclick=()=>{const u=$("refLink").textContent;if(navigator.share)navigator.share({title:"Libaas-e-Rahat",text:"لباسِ راحت کے خوبصورت ملبوسات یہاں دیکھیں:",url:u}).catch(()=>{});else window.open("https://wa.me/?text="+encodeURIComponent("لباسِ راحت کے ملبوسات دیکھیں: "+u),"_blank")};
$("logoutBtn").onclick=async()=>{await db.auth.signOut();location.reload()};
db.auth.onAuthStateChange((_event,session)=>{
 if(session?.user){currentUser=session.user;loadUser();}
 else{currentUser=null;partner=null;isAdmin=false;["signedCard","applyCard","pendingCard","rejectedCard","partnerArea","adminArea"].forEach(id=>show(id,false));show("authCard",true);show("intro",true);}
});
(async()=>{
 const {data,error}=await db.auth.getSession();
 if(error){setAuthMessage("سیشن چیک نہیں ہوسکا: "+error.message,true);return;}
 if(data.session){currentUser=data.session.user;await loadUser();}
 else{
  const ref=new URLSearchParams(location.search).get("ref");
  if(ref)$("intro").insertAdjacentHTML("beforeend",'<p class="notice">آپ کو ایک پارٹنر کے لنک سے لباسِ راحت پر خوش آمدید۔ اکاؤنٹ بنا کر خریداری مکمل کریں۔</p>');
 }
})();
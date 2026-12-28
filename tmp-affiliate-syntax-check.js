
const SB_URL="https://snkojsagkwbierzrkrvv.supabase.co";
const SB_KEY="sb_publishable_OnzZ10TSRu8t0eGJLkqkAQ_58dn-3Xu";
let db=null,currentAdminRole=null;
let currentStoreCountry="Pakistan";try{currentStoreCountry=localStorage.getItem("lr_store_country")||"Pakistan";}catch(e){}
let products=[],cart={},appliedDiscount=null,settings={fee:150,wa:"",was:[],payment_accounts:[],international_shipping:{enabled:false,base_currency:"PKR",countries:[]},social_links:[],delivery_areas:[{name:"دیگر شہر (Other City)",fee:250,active:true}]},activeFilter="تمام",storeOrders=[],currentAdminUser=null;
try{const savedCart=JSON.parse(localStorage.getItem("lr_cart")||"{}");if(savedCart&&typeof savedCart==="object"&&!Array.isArray(savedCart))cart=savedCart;}catch(e){console.warn("پرانا کارٹ ڈیٹا درست نہیں تھا؛ نیا کارٹ شروع کیا گیا۔",e);try{localStorage.removeItem("lr_cart")}catch(_){}}
function money(n){return "Rs. "+Number(n||0).toLocaleString("en-PK")}
function customerMoney(n){const c=selectedShippingCountry();return c?c.currency+" "+(Number(n||0)/Number(c.rate_pkr||1)).toLocaleString(undefined,{maximumFractionDigits:2}):money(n);}
function onStoreCountryChange(value){currentStoreCountry=value||"Pakistan";const valid=currentStoreCountry==="Pakistan"||(settings.international_shipping?.countries||[]).some(function(c){return c.active&&c.country===currentStoreCountry;});if(!valid)currentStoreCountry="Pakistan";try{localStorage.setItem("lr_store_country",currentStoreCountry);}catch(e){}const top=document.getElementById("storeCountrySelect"),checkout=document.getElementById("shippingCountry");if(top)top.value=currentStoreCountry;if(checkout)checkout.value=currentStoreCountry;onShippingCountryChange();renderProducts();if(typeof renderCart==="function")renderCart();}
function esc(s){return String(s??"").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function saveCart(){localStorage.setItem("lr_cart",JSON.stringify(cart))}
function updateCount(){document.getElementById("cartCount").textContent=Object.values(cart).reduce(function(a,b){return a+b},0)}
const SOCIAL_PLATFORMS=["Facebook","TikTok","Instagram","X (Twitter)","YouTube","Pinterest"];
function addSocialLinkEditor(value){const el=document.getElementById("socialLinkEditors");if(!el)return;if(el.children.length>=10)return alert("زیادہ سے زیادہ 10 سوشل میڈیا لنکس شامل کیے جا سکتے ہیں۔");const item=value||{platform:"Facebook",url:"",active:true};const row=document.createElement("div");row.className="admin-item social-link-row";row.style.cssText="display:grid;grid-template-columns:1fr;gap:8px;margin:9px 0;padding:12px";row.innerHTML='<select data-social-platform>'+SOCIAL_PLATFORMS.map(function(p){return '<option value="'+esc(p)+'" '+(p===item.platform?'selected':'')+'>'+esc(p)+'</option>'}).join("")+'</select><input data-social-url type="url" inputmode="url" placeholder="https://..." value="'+esc(item.url||"")+'"><label class="checkline"><input data-social-active type="checkbox" '+(item.active!==false?'checked':'')+'> ویب سائٹ پر دکھائیں</label><button type="button" class="smallbtn danger" onclick="this.closest(\'.social-link-row\').remove()">حذف کریں</button>';el.appendChild(row);}
function renderSocialLinkEditors(items){const el=document.getElementById("socialLinkEditors");if(!el)return;el.innerHTML="";(Array.isArray(items)?items:[]).forEach(function(x){addSocialLinkEditor(x)});}
function socialIcon(platform){const p=String(platform||"").toLowerCase();const paths={facebook:'<path fill="currentColor" d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.3v3h2.8v8z"/>',tiktok:'<path fill="currentColor" d="M15 3h3c.2 2 1.3 3.5 3.5 4v3.1a8 8 0 0 1-3.5-1.2v6.2a5.6 5.6 0 1 1-5.6-5.6c.4 0 .8 0 1.2.1v3.2a2.5 2.5 0 1 0 1.4 2.3z"/>',instagram:'<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.7" r="1.2" fill="currentColor"/>',x:'<path fill="currentColor" d="M4 3h4.8l4.6 6.2L18.5 3H21l-6.5 7.6L22 21h-4.8l-5.1-6.9L6 21H3.5l7-8.2z"/>',youtube:'<rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor"/><path d="m10 9 5 3-5 3z" fill="#fff"/>',pinterest:'<circle cx="12" cy="12" r="10" fill="currentColor"/><text x="12" y="18" text-anchor="middle" font-size="16" font-weight="bold" fill="#fff">P</text>'};let key=p.startsWith("facebook")?"facebook":p==="tiktok"?"tiktok":p==="instagram"?"instagram":p.startsWith("x")?"x":p==="youtube"?"youtube":"pinterest";return '<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[key]+'</svg>';}
function renderSocialLinks(){const links=(settings.social_links||[]).filter(function(x){return x.active!==false&&x.url;});const make=function(x){return '<a class="social-icon-link" href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(x.platform)+'" title="'+esc(x.platform)+'">'+socialIcon(x.platform)+'</a>';};const footer=document.getElementById("footerSocialLinks"),menu=document.getElementById("menuSocialLinks"),home=document.getElementById("homeSocialLinks"),section=document.getElementById("socialFollowSection");const html=links.map(function(x){return make(x).replace('class="social-icon-link"','class="social-icon-link" data-platform="'+esc(x.platform)+'"')}).join("");if(footer)footer.innerHTML=html;if(menu)menu.innerHTML=html;if(home)home.innerHTML=html;if(section)section.style.display=links.length?"block":"none";}
function readSocialLinkEditors(){return Array.from(document.querySelectorAll("#socialLinkEditors .social-link-row")).map(function(row){return {platform:row.querySelector("[data-social-platform]").value,url:row.querySelector("[data-social-url]").value.trim(),active:row.querySelector("[data-social-active]").checked};}).filter(function(x){return x.url;});}
function countryFlag(name){const key=String(name||"").trim().toLowerCase();const map={"pakistan":"PK","united states":"US","usa":"US","united states of america":"US","america":"US","united kingdom":"GB","uk":"GB","great britain":"GB","england":"GB","saudi arabia":"SA","uae":"AE","united arab emirates":"AE","canada":"CA","australia":"AU","new zealand":"NZ","india":"IN","china":"CN","japan":"JP","turkey":"TR","türkiye":"TR","turkiye":"TR","qatar":"QA","kuwait":"KW","bahrain":"BH","oman":"OM","germany":"DE","france":"FR","italy":"IT","spain":"ES","netherlands":"NL","belgium":"BE","switzerland":"CH","sweden":"SE","norway":"NO","denmark":"DK","finland":"FI","ireland":"IE","portugal":"PT","poland":"PL","russia":"RU","ukraine":"UA","south africa":"ZA","nigeria":"NG","kenya":"KE","egypt":"EG","bangladesh":"BD","sri lanka":"LK","nepal":"NP","malaysia":"MY","singapore":"SG","indonesia":"ID","thailand":"TH","south korea":"KR","korea":"KR","philippines":"PH","iran":"IR","iraq":"IQ","afghanistan":"AF","mexico":"MX","brazil":"BR","argentina":"AR","chile":"CL","colombia":"CO","maldives":"MV"};const code=map[key];if(!code)return "🌐";return String.fromCodePoint(...code.split("").map(ch=>127397+ch.charCodeAt(0)));}
function renderCustomerDeliveryAreas(){const field=document.getElementById("customerArea"),checkout=document.getElementById("shippingCountry"),top=document.getElementById("storeCountrySelect");if(field)field.placeholder="اپنا شہر لکھیں، مثلاً کراچی، حیدرآباد، لاہور یا جھڈو";const cfg=settings.international_shipping||{},countries=cfg.enabled&&Array.isArray(cfg.countries)?cfg.countries.filter(function(c){return c.active&&c.country&&/^[A-Z]{3}$/.test(c.currency)&&Number(c.rate_pkr)>0;}):[],options='<option value="Pakistan">🇵🇰 Pakistan (PKR)</option>'+countries.map(function(c){return '<option value="'+esc(c.country)+'">'+countryFlag(c.country)+' '+esc(c.country)+' ('+esc(c.currency)+')</option>';}).join("");[checkout,top].forEach(function(el){if(!el)return;el.innerHTML=options;el.value=Array.from(el.options).some(function(o){return o.value===currentStoreCountry;})?currentStoreCountry:"Pakistan";});if(checkout)checkout.value=top?top.value:(checkout.value||"Pakistan");currentStoreCountry=checkout?.value||"Pakistan";onShippingCountryChange();}
function selectedShippingCountry(){const v=document.getElementById("shippingCountry")?.value||"Pakistan";return v==="Pakistan"?null:((settings.international_shipping?.countries||[]).find(function(c){return c.active&&c.country===v;})||null);}
function onShippingCountryChange(){const selector=document.getElementById("shippingCountry");if(selector){currentStoreCountry=selector.value||"Pakistan";const top=document.getElementById("storeCountrySelect");if(top)top.value=currentStoreCountry;try{localStorage.setItem("lr_store_country",currentStoreCountry);}catch(e){}}const intl=selectedShippingCountry(),en=document.documentElement.lang==="en",countryLabel=document.getElementById("shippingCountryLabel"),label=document.getElementById("customerAreaLabel"),field=document.getElementById("customerArea"),payment=document.getElementById("payment");if(countryLabel)countryLabel.textContent=en?"Delivery Country":"ڈیلیوری کا ملک";if(label)label.textContent=en?(intl?"City / State / ZIP Code":"City / Delivery Area"):(intl?"شہر / صوبہ / پوسٹل کوڈ":"شہر / ڈیلیوری کا علاقہ");if(field)field.placeholder=en?(intl?"Enter city, state and ZIP / postal code":"Enter your city, e.g. Karachi, Hyderabad or Lahore"):(intl?"اپنا شہر، ریاست اور پوسٹل کوڈ درج کریں":"اپنا شہر لکھیں، مثلاً کراچی، حیدرآباد، لاہور یا جھڈو");if(payment){const cod=payment.querySelector('option[value="cod"]');if(cod){cod.disabled=!!intl;if(intl&&payment.value==="cod")payment.value="online";}}togglePaymentDetails();renderCart();}
function renderDeliveryAreaEditors(){const el=document.getElementById("deliveryAreaEditors");if(!el)return;const areas=settings.delivery_areas||[{name:"دیگر شہر (Other City)",fee:250,active:true}];el.innerHTML=areas.map(function(x){return '<div class="admin-item delivery-area-row" style="display:grid;grid-template-columns:1fr 100px auto auto;gap:8px;align-items:center"><input data-area-name value="'+esc(x.name||"")+'" placeholder="شہر / علاقہ"><input data-area-fee type="number" min="0" value="'+Number(x.fee||0)+'" placeholder="فیس"><label class="checkline"><input data-area-active type="checkbox" '+(x.active!==false?'checked':'')+'> فعال</label><button type="button" class="smallbtn danger" onclick="this.closest(\'.delivery-area-row\').remove()">حذف</button></div>';}).join("");}
function addDeliveryAreaEditor(){const el=document.getElementById("deliveryAreaEditors");if(!el)return;const row=document.createElement("div");row.className="admin-item delivery-area-row";row.style.cssText="display:grid;grid-template-columns:1fr 100px auto auto;gap:8px;align-items:center";row.innerHTML='<input data-area-name placeholder="شہر / علاقہ"><input data-area-fee type="number" min="0" value="150" placeholder="فیس"><label class="checkline"><input data-area-active type="checkbox" checked> فعال</label><button type="button" class="smallbtn danger" onclick="this.closest(\'.delivery-area-row\').remove()">حذف</button>';el.appendChild(row);}
async function loadStore(){
 const results=await Promise.all([db.from("products").select("*").eq("active",true).order("created_at",{ascending:false}),db.from("store_settings").select("*").eq("id",1).maybeSingle()]);
 if(results[0].error){console.error(results[0].error);document.getElementById("products").innerHTML='<p class="muted">مصنوعات لوڈ نہیں ہو سکیں۔</p>';return}
 products=results[0].data||[];
 renderHeroSlideshow();
 Object.keys(cart).forEach(function(id){const p=products.find(function(x){return String(x.id)===String(id)});if(!p||Number(p.stock)<=0)delete cart[id];else if(Number(cart[id])>Number(p.stock))cart[id]=Number(p.stock);});
 saveCart();
 if(results[1].data){settings.delivery_areas=Array.isArray(results[1].data.delivery_areas)&&results[1].data.delivery_areas.length?results[1].data.delivery_areas:[{name:"دیگر شہر (Other City)",fee:Number(results[1].data.delivery_fee||250),active:true}];settings.fee=Number(results[1].data.delivery_fee||150);settings.wa=results[1].data.whatsapp_number||"";settings.was=results[1].data.whatsapp_numbers||(settings.wa?[settings.wa]:[]);settings.whatsapp_visibility=results[1].data.whatsapp_visibility||[true,true,true];settings.order_whatsapp_index=Number(results[1].data.order_whatsapp_index||0);settings.payment_accounts=Array.isArray(results[1].data.payment_accounts)?results[1].data.payment_accounts:[];settings.international_shipping=results[1].data.international_shipping||{enabled:false,base_currency:"PKR",countries:[]};settings.social_links=Array.isArray(results[1].data.social_links)?results[1].data.social_links:[];settings.top_notice=results[1].data.top_notice||"🇵🇰 لباسِ راحت — پاکستان بھر میں ڈیلیوری دستیاب ہے | آپ کا پسندیدہ لباس، آپ کی دہلیز تک";settings.show_contact=results[1].data.show_contact!==false;}renderCustomerDeliveryAreas();
 renderTopNotice();renderFooterContact();renderSocialLinks();
 renderProducts();updateCount();
 openSharedStoreProduct();
}
function renderFooterContact(){const el=document.getElementById("footerContact");if(!el)return;const en=document.documentElement.lang==="en";const visibility=settings.whatsapp_visibility||[true,true,true];const nums=(settings.was||[]).map(function(n,i){return {number:n,index:i}}).filter(function(x){return Boolean(x.number)&&visibility[x.index]!==false;});const heading=en?"Contact & Orders":"رابطہ اور آرڈر";const icon='<svg class="footer-wa-icon" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3.2A12.7 12.7 0 0 0 5.1 22.4L3.5 28.5l6.3-1.6A12.8 12.8 0 1 0 16 3.2Zm0 23.1c-2 0-3.9-.5-5.6-1.5l-.4-.2-3.7 1 1-3.6-.2-.4A10.1 10.1 0 1 1 16 26.3Zm5.6-7.6c-.3-.2-1.8-.9-2.1-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.2 8.2 0 0 1-2.5-1.5 9.4 9.4 0 0 1-1.7-2.1c-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6s-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4s-1.2 1.2-1.2 2.8 1.2 3.2 1.4 3.4a12.7 12.7 0 0 0 4.9 4.3c.7.3 1.2.5 1.7.6.7.2 1.3.2 1.8.1.6-.1 1.8-.7 2.1-1.4.3-.7.3-1.3.2-1.4-.1-.2-.3-.3-.6-.4Z"/></svg>';if(settings.show_contact&&nums.length){el.innerHTML="<b>"+heading+"</b>"+nums.map(function(x){const intl=x.number.replace(/\\D/g,"").replace(/^0/,"92");return '<p class="footer-wa-row"><a class="footer-wa-link" href="https://wa.me/'+esc(intl)+'" target="_blank" rel="noopener">'+icon+'<span>'+(en?"WhatsApp Number ":"واٹس ایپ نمبر ")+(x.index+1)+': '+esc(x.number)+'</span></a></p>';}).join("");}else{el.innerHTML="<b>"+heading+"</b><p>"+(en?"Contact number is currently unavailable.":"رابطہ نمبر فی الحال دستیاب نہیں۔")+"</p>";}}
function getProductImages(p){let arr=Array.isArray(p.image_urls)?p.image_urls:[];if(!arr.length&&p.image_url)arr=[p.image_url];return arr.filter(Boolean).slice(0,3)}

let heroSlideTimer=null,heroSlideIndex=0;
function showHeroSlide(index){
 const root=document.getElementById("heroSlideshow");if(!root)return;
 const slides=[...root.querySelectorAll(".hero-slide")],dots=[...root.querySelectorAll(".hero-slide-dot")];
 if(!slides.length)return;
 heroSlideIndex=(index+slides.length)%slides.length;
 slides.forEach(function(el,i){el.classList.toggle("active",i===heroSlideIndex);el.setAttribute("aria-hidden",i===heroSlideIndex?"false":"true");});
 dots.forEach(function(el,i){el.classList.toggle("active",i===heroSlideIndex);el.setAttribute("aria-current",i===heroSlideIndex?"true":"false");});
}
function renderHeroSlideshow(){
 const root=document.getElementById("heroSlideshow");if(!root)return;
 const seen=new Set(),items=[];
 products.filter(function(p){return Number(p.stock)>0;}).forEach(function(p){
  getProductImages(p).forEach(function(url){
   if(url&&!seen.has(url)&&items.length<8){seen.add(url);items.push({url:url,name:p.name||"خوبصورت کلیکشن",category:p.category||"لباسِ راحت"});}
  });
 });
 if(!items.length)return;
 root.classList.add("has-slides");
 root.innerHTML=items.map(function(item,i){
  return '<div class="hero-slide hero-slide-tone-'+(i%6)+(i===0?' active':'')+'" aria-hidden="'+(i===0?'false':'true')+'"><img src="'+esc(item.url)+'" alt="'+esc(item.name)+'" '+(i===0?'fetchpriority="high"':'loading="lazy"')+'><div class="hero-slide-caption"><small>'+esc(item.category)+'</small><strong>'+esc(item.name)+'</strong><span>لباسِ راحت — نفاست، خوبصورتی اور اعتماد</span></div></div>';
 }).join("")+(items.length>1?'<div class="hero-slide-dots" aria-label="تصویری سلائیڈ منتخب کریں">'+items.map(function(_,i){return '<button type="button" class="hero-slide-dot '+(i===0?'active':'')+'" aria-label="تصویر '+(i+1)+'" aria-current="'+(i===0?'true':'false')+'" onclick="showHeroSlide('+i+')"></button>';}).join("")+'</div>':'');
 heroSlideIndex=0;
 if(heroSlideTimer){clearInterval(heroSlideTimer);heroSlideTimer=null;}
 if(items.length>1)heroSlideTimer=window.setInterval(function(){if(!document.hidden)showHeroSlide(heroSlideIndex+1);},10000);
}
let productViewMode="detail";
function setProductViewMode(mode){
 productViewMode=mode==="detail"?"detail":"image";
 const grid=document.getElementById("products");
 if(grid){grid.classList.toggle("view-image",productViewMode==="image");grid.classList.toggle("view-detail",productViewMode==="detail");}
 const imageBtn=document.getElementById("productImageViewBtn"),detailBtn=document.getElementById("productDetailViewBtn");
 if(imageBtn){imageBtn.classList.toggle("active",productViewMode==="image");imageBtn.setAttribute("aria-pressed",String(productViewMode==="image"));}
 if(detailBtn){detailBtn.classList.toggle("active",productViewMode==="detail");detailBtn.setAttribute("aria-pressed",String(productViewMode==="detail"));}
 const en=document.body.classList.contains("store-english");
 if(imageBtn){imageBtn.title=en?"Photos only":"صرف تصاویر";imageBtn.setAttribute("aria-label",imageBtn.title);}
 if(detailBtn){detailBtn.title=en?"Prices and full details":"قیمت اور مکمل تفصیل";detailBtn.setAttribute("aria-label",detailBtn.title);}
}
function productPriceMarkup(p){const original=Number(p.original_price||p.price||0),discounted=Number(p.discounted_price||0),hasDiscount=discounted>0&&original>0&&discounted<original;const current=hasDiscount?discounted:Number(p.price||original);if(hasDiscount){const percent=Math.round((original-discounted)*100/original);return '<span class="price-old" style="text-decoration:line-through;color:#8d7b70;font-size:.9em;margin-inline-end:7px">'+money(original)+'</span><span class="price">'+money(current)+'</span><span class="discount-pill" style="display:inline-block;margin-inline-start:7px;background:#a53d36;color:white;border-radius:6px;padding:3px 7px;font-size:11px;font-weight:800">'+percent+'% OFF</span>'}return '<span class="price">'+money(current)+'</span>'}
let currentProductPage=1;
const PRODUCTS_PER_PAGE=12;
function goToProductPage(page){currentProductPage=Math.max(1,Number(page)||1);renderProducts();const section=document.getElementById('collection');if(section)section.scrollIntoView({behavior:'smooth',block:'start'});}
function renderCollectionPagination(totalPages){const el=document.getElementById('collectionPagination');if(!el)return;if(totalPages<=1){el.innerHTML='';return;}const en=document.body.classList.contains('store-english');let html='<button type="button" '+(currentProductPage===1?'disabled':'')+' onclick="goToProductPage('+(currentProductPage-1)+')">‹</button>';for(let i=1;i<=totalPages;i++){html+='<button type="button" class="'+(i===currentProductPage?'active':'')+'" aria-current="'+(i===currentProductPage?'page':'false')+'" onclick="goToProductPage('+i+')">'+i+'</button>';}html+='<button type="button" '+(currentProductPage===totalPages?'disabled':'')+' onclick="goToProductPage('+(currentProductPage+1)+')">›</button>';el.innerHTML=html;el.setAttribute('aria-label',en?'Collection pages':'کلیکشن کے صفحات');}
function renderProducts(){
 const term=(document.getElementById("storeProductSearch")?.value||"").trim().toLocaleLowerCase();
 const list=products.filter(function(p){const matchesCategory=activeFilter==="تمام"||p.category===activeFilter;const searchable=[p.name,p.description,p.fabric,p.fabric_details,p.category,p.code,p.product_code].filter(Boolean).join(" ").toLocaleLowerCase();return Number(p.stock)>0&&matchesCategory&&(!term||searchable.includes(term));});
 const totalPages=Math.ceil(list.length/PRODUCTS_PER_PAGE);if(currentProductPage>Math.max(1,totalPages))currentProductPage=Math.max(1,totalPages);const start=(currentProductPage-1)*PRODUCTS_PER_PAGE;const pageList=list.slice(start,start+PRODUCTS_PER_PAGE);
 document.getElementById("products").innerHTML=pageList.map(function(p){
  const firstImage=getProductImages(p)[0]||p.image_url;
  const codeTag='<small style="position:absolute;bottom:8px;left:8px;z-index:5;background:#fffaf0;color:#68452d;border:1px solid #d9bd91;border-radius:6px;padding:2px 6px;font-size:9px;font-weight:800;letter-spacing:.3px;box-shadow:0 1px 5px #0002">'+productCode(p)+'</small>';
   const original=Number(p.original_price||p.price||0),discounted=Number(p.discounted_price||0),hasDiscount=discounted>0&&original>discounted,discountPercent=hasDiscount?Math.round((original-discounted)*100/original):0;
  const saleBadge=hasDiscount?'<span class="sale-badge">'+discountPercent+'% OFF</span>':'';
  const art=firstImage?'<div class="product-art has-photo" role="button" tabindex="0" aria-label="تفصیل اور آرڈر دیکھیں" onclick="openProductDetail(this.parentElement.dataset.pid)" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();openProductDetail(this.parentElement.dataset.pid)}" style="position:relative;cursor:pointer"><img src="'+esc(firstImage)+'" alt="'+esc(p.name)+'" loading="lazy">'+codeTag+'<i class="tag">'+esc(p.category||"سوٹ")+'</i>'+saleBadge+'</div>':'<div class="product-art" style="position:relative;--fabric1:#b88f83;--fabric2:#e8cfc3"><span>LR</span>'+codeTag+'<i class="tag">'+esc(p.category||"سوٹ")+'</i>'+saleBadge+'</div>';
  return '<article class="product" data-pid="'+p.id+'">'+art+'<div class="product-card-info"><h3>'+esc(p.name||"")+'</h3><p>'+esc(p.description||p.fabric_details||p.fabric||"")+'</p></div><div class="product-card-price">'+productPriceMarkup(p)+'</div><button type="button" class="product-detail-cta" onclick="openProductDetail(\''+p.id+'\')"><span class="cta-icon">✦</span><span>تفصیل دیکھیں اور خریدیں</span><span class="cta-arrow">←</span></button></article>';
 }).join("")||'<p class="muted">ابھی کلیکشن شامل کی جا رہی ہے۔ جلد تشریف لائیں۔</p>';
 renderCollectionPagination(totalPages);
 setProductViewMode(productViewMode);
}
function openProductDetail(id){
 let p=products.find(function(x){return String(x.id)===String(id)});if(!p||Number(p.stock)<=0){alert("معذرت، یہ سوٹ اب دستیاب نہیں ہے۔");return;}
 let imgs=getProductImages(p),first=imgs[0]||p.image_url;
 let thumbs=imgs.length>1?'<div style="display:flex;gap:9px;flex-wrap:wrap;justify-content:center">'+imgs.map(function(u,i){return '<button type="button" onclick="showProductPhoto(\''+p.id+'\','+i+')" style="padding:3px;border:2px solid '+(i===0?'#c7a46a':'#eadfd2')+';border-radius:10px;background:white"><img src="'+esc(u)+'" alt="سوٹ کی تصویر '+(i+1)+'" style="width:68px;height:76px;object-fit:cover;border-radius:7px"></button>'}).join("")+'</div>':'';
 let el=document.getElementById("productDetail");if(!el)return;
 el.innerHTML='<div style="display:grid;gap:12px"><div style="background:#f7eee5;border-radius:16px;padding:8px;text-align:center"><img id="productMainPhoto" src="'+esc(first||"")+'" alt="'+esc(p.name)+'" style="width:100%;max-height:420px;object-fit:contain;border-radius:12px;'+(!first?'display:none':'')+'">'+(!first?'<div class="product-art"><span>LIBAAS E RAAHAT</span></div>':'')+'</div>'+thumbs+'<h2 style="margin:4px 0">'+esc(p.name)+'</h2><small style="display:inline-block;margin:0 0 5px;padding:3px 8px;border-radius:6px;background:#f5e8d4;color:#68452d;font-size:10px;font-weight:800">سوٹ نمبر: '+productCode(p)+'</small><div style="font-size:1.35rem;font-weight:800;color:#9a6b43">'+productPriceMarkup(p)+'</div><section class="product-story"><div class="story-intro"><span>LIBAAS E RAAHAT</span><h3>'+esc(p.name)+'</h3><p>'+esc(p.description||"نفاست، آرام اور خوبصورت انداز کا حسین امتزاج۔")+'</p></div><h3>🧵 پروڈکٹ کی تفصیل</h3><div class="story-grid"><div><b>🧶 فیبرک / کوالٹی</b><p>'+esc(p.fabric_details||p.fabric||p.category||"تفصیل دستیاب نہیں")+'</p></div><div><b>✨ کام / کڑھائی</b><p>'+esc(p.work_details||"خوبصورت اور نفیس فنشنگ")+'</p></div><div><b>🎀 سوٹ میں شامل</b><p>'+esc(p.includes_details||"مزید تفصیل جلد شامل ہوگی")+'</p></div><div><b>🌙 موسم / استعمال</b><p>'+esc(p.season_details||"ہر موقع کے لیے")+'</p></div></div><div class="story-highlights"><b>💖 آپ کو کیوں پسند آئے گا</b><ul>'+(p.highlights?String(p.highlights).split(/\r?\n/).filter(Boolean).map(function(x){return "<li>"+esc(x)+"</li>"}).join(""):"<li>آرام دہ اور نفیس انتخاب</li><li>خوبصورت ڈیزائن اور بہترین فنشنگ</li>")+'</ul></div><p class="stock-line"><span>محدود اسٹاک ہے</span>: '+Number(p.stock||0)+'</p></section><div class="admin-note"><b>ادائیگی</b><p style="margin:6px 0">کیش آن ڈیلیوری دستیاب ہے۔ آن لائن ادائیگی کے لیے چیک آؤٹ پر دستیاب اکاؤنٹ منتخب کریں۔</p></div><div class="field"><label>مقدار منتخب کریں</label><input id="detailQty" type="number" min="1" max="'+Math.max(1,Number(p.stock||0))+'" value="1" '+(p.stock<=0?"disabled":"")+'></div><button class="wide" '+(p.stock<=0?"disabled":"")+' onclick="detailAddToCart(\''+p.id+'\')">🛒 کارٹ میں شامل کریں</button><button class="wide" style="background:#9b7658" '+(p.stock<=0?"disabled":"")+' onclick="detailBuyNow(\''+p.id+'\')">ابھی آرڈر کریں</button><button type="button" class="wide" style="background:#386b58" onclick="shareStoreProduct(\''+p.id+'\')">پروڈکٹ شیئر کریں</button><button type="button" class="wide" style="background:#eee5d8;color:#382a20" onclick="copyStoreProductLink(\''+p.id+'\')">لنک کاپی کریں</button></div>';
 document.getElementById("productModal").classList.add("show");
 window.setTimeout(scrollProductOrder,180);
}
function storeProductUrl(id){const u=new URL(location.origin+location.pathname);u.searchParams.set("product",String(id));return u.toString();}
async function copyStoreProductLink(id){
 const p=products.find(function(x){return String(x.id)===String(id)});if(!p)return;const url=storeProductUrl(id);
 try{if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(url);else{const box=document.createElement("textarea");box.value=url;box.style.position="fixed";box.style.opacity="0";document.body.appendChild(box);box.select();const ok=document.execCommand("copy");box.remove();if(!ok)throw new Error("copy failed");}alert("پروڈکٹ لنک کاپی ہوگیا۔ اب اسے WhatsApp یا کسی بھی جگہ شیئر کریں۔");}catch(e){prompt("یہ لنک کاپی کریں:",url);}
}
async function shareStoreProduct(id){const p=products.find(function(x){return String(x.id)===String(id)});if(!p)return;const url=storeProductUrl(id),text="لباسِ راحت کا یہ خوبصورت سوٹ دیکھیں: "+p.name;if(navigator.share){try{await navigator.share({title:p.name,text,url});}catch(e){}}else window.open("https://wa.me/?text="+encodeURIComponent(text+" "+url),"_blank");}
function openSharedStoreProduct(){const id=new URLSearchParams(location.search).get("product");if(!id)return;const p=products.find(function(x){return String(x.id)===String(id)});if(p&&Number(p.stock)>0)openProductDetail(id);}
function scrollProductOrder(){const area=document.querySelector("#productDetail .wide");if(area)area.scrollIntoView({behavior:"smooth",block:"center"});}
function showProductPhoto(id,index){let p=products.find(function(x){return String(x.id)===String(id)});if(!p)return;let url=getProductImages(p)[index];if(!url)return;let main=document.getElementById("productMainPhoto");if(main){main.src=url;main.style.display="block"}document.querySelectorAll("#productDetail button").forEach(function(b,i){if(b.querySelector("img"))b.style.borderColor=i===index?"#c7a46a":"#eadfd2"})}

function detailAddToCart(id){let p=products.find(function(x){return x.id===id}),q=Math.max(1,Number(document.getElementById("detailQty")?.value||1));if(!p||q>p.stock)return alert("منتخب مقدار دستیاب اسٹاک سے زیادہ ہے۔");if((cart[id]||0)+q>p.stock)return alert("کارٹ میں موجود مقدار ملا کر اسٹاک سے زیادہ ہو رہی ہے۔");cart[id]=(cart[id]||0)+q;saveCart();updateCount();closeModal("productModal");openCart()}
function detailBuyNow(id){let p=products.find(function(x){return String(x.id)===String(id)}),q=Math.max(1,Number(document.getElementById("detailQty")?.value||1));if(!p||q>p.stock)return alert("منتخب مقدار دستیاب اسٹاک سے زیادہ ہے۔");cart={};cart[id]=q;saveCart();updateCount();closeModal("productModal");openCart()}
function searchStoreProducts(value){currentProductPage=1;activeFilter="تمام";document.querySelectorAll(".menu-filter").forEach(function(x,i){x.classList.toggle("active",i===0);});renderProducts();}
function setFilter(f,b){currentProductPage=1;activeFilter=f;document.querySelectorAll(".menu-filter").forEach(function(x){x.classList.remove("active")});if(b)b.classList.add("active");renderProducts()}
function toggleMenuCollections(button){const list=button.closest(".menu-collections");if(!list)return;const expanded=list.classList.toggle("collapsed")===false;button.setAttribute("aria-expanded",String(expanded));}
function selectMenuCollection(f,b){setFilter(f,b);closeStoreMenu();const section=document.getElementById("collection");if(section)section.scrollIntoView({behavior:"smooth",block:"start"});}
function addCart(id){let p=products.find(function(x){return x.id===id});if(!p)return;if((cart[id]||0)>=p.stock)return alert("معذرت، اتنی تعداد دستیاب نہیں۔");cart[id]=(cart[id]||0)+1;saveCart();updateCount();openCart()}
function openCart(){
 const modal=document.getElementById("cartModal");
 if(!modal){console.error("Shopping cart modal is missing");return}
 modal.classList.add("show");
 try{renderCart()}catch(err){console.error("Cart render error:",err);const items=document.getElementById("cartItems");if(items)items.innerHTML='<p class="muted">کارٹ لوڈ کرنے میں مسئلہ آیا۔ براہِ کرم دوبارہ کوشش کریں۔</p>'}
}
function getFreeDeliveryOffer(){const cfg=settings.international_shipping||{},offer=cfg.free_delivery_offer||{};return {enabled:offer.enabled!==false,message:offer.message||"بینک ٹرانسفر، جاز کیش اور ایزی پیسہ پر فری ڈیلیوری",methods:Array.isArray(offer.methods)?offer.methods:["bank","jazzcash","easypaisa"]};}
function getDiscountConfig(){const d=(settings.international_shipping||{}).discount_code||{};return {enabled:d.enabled===true,code:String(d.code||"").trim().toUpperCase(),type:d.type==="fixed"?"fixed":"percent",value:Math.max(0,Number(d.value)||0)};}
function calculateDiscount(subtotal){if(!appliedDiscount)return 0;const amount=appliedDiscount.type==="percent"?subtotal*appliedDiscount.value/100:appliedDiscount.value;return Math.min(subtotal,Math.max(0,amount));}
function applyDiscountCode(){const input=document.getElementById("discountCodeInput"),status=document.getElementById("discountCodeStatus"),config=getDiscountConfig(),code=String(input?.value||"").trim().toUpperCase();if(!code){appliedDiscount=null;if(status)status.textContent="براہ کرم ڈسکاؤنٹ کوڈ درج کریں۔";renderCart();return;}if(!config.enabled||!config.code||code!==config.code){appliedDiscount=null;if(status){status.textContent="یہ ڈسکاؤنٹ کوڈ درست یا فعال نہیں ہے۔";status.style.color="#a33";}renderCart();return;}if(config.value<=0||(config.type==="percent"&&config.value>100)){appliedDiscount=null;if(status)status.textContent="اس کوڈ کی رعایت فی الحال دستیاب نہیں۔";renderCart();return;}appliedDiscount={code:code,type:config.type,value:config.value};if(status){status.textContent="✓ ڈسکاؤنٹ کوڈ لاگو ہوگیا!";status.style.color="#26734d";}renderCart();}
function removeDiscountCode(){appliedDiscount=null;const input=document.getElementById("discountCodeInput"),status=document.getElementById("discountCodeStatus");if(input)input.value="";if(status)status.textContent="ڈسکاؤنٹ ہٹا دیا گیا۔";renderCart();}
function selectedOnlinePaymentAccount(){const accounts=Array.isArray(settings.payment_accounts)?settings.payment_accounts:[];return accounts[Number(document.getElementById("paymentAccount")?.value||0)]||null;}
function isEligibleFreeDeliveryPayment(){const offer=getFreeDeliveryOffer();if(selectedShippingCountry()||(document.getElementById("payment")?.value||"cod")!=="online"||!offer.enabled)return false;const service=String(selectedOnlinePaymentAccount()?.service||"").toLowerCase().replaceAll(" ","").replaceAll("-","").replaceAll("_","");const type=/(easypaisa|ایزیپیسہ)/i.test(service)?"easypaisa":/(jazzcash|جازکیش)/i.test(service)?"jazzcash":/(bank|بینک|hbl|ubl|mcb|meezan|alfalah|faysal|askari|nbp)/i.test(service)?"bank":"";return !!type&&offer.methods.includes(type);}
function getCheckoutDeliveryFee(baseFee){return isEligibleFreeDeliveryPayment()?0:Number(baseFee||0);}
function renderCheckoutOfferNotice(){const el=document.getElementById("freeDeliveryOfferNotice");if(!el)return;const offer=getFreeDeliveryOffer(),isPakistanDelivery=!selectedShippingCountry();el.textContent="🎁 "+offer.message;el.classList.toggle("hidden",!offer.enabled||!isPakistanDelivery);}
function renderCart(){
 document.querySelectorAll("#cartModal .total,#cartModal .field").forEach(function(x){x.style.display="";});document.getElementById("submitOrderBtn").style.display="";document.getElementById("checkoutNote").style.display="";
 let rows=Object.entries(cart).filter(function(x){return x[1]>0}).map(function(x){let p=products.find(function(y){return y.id===x[0]});return p?'<div class="cartline"><div><b>'+esc(p.name)+'</b><br><span class="muted">'+customerMoney(p.price)+' × '+x[1]+'</span></div><div class="qty"><button onclick="changeQty(\''+x[0]+'\',-1)">−</button>'+x[1]+'<button onclick="changeQty(\''+x[0]+'\',1)">+</button></div><b>'+customerMoney(p.price*x[1])+'</b></div>':""}).join("");
 document.getElementById("cartItems").innerHTML=rows||'<p class="muted">آپ کا کارٹ ابھی خالی ہے۔</p>';
 let sub=Object.entries(cart).reduce(function(s,x){let p=products.find(function(y){return y.id===x[0]});return s+(p?p.price*x[1]:0)},0);const discountAmount=calculateDiscount(sub),discountRow=document.getElementById("discountTotalRow"),discountDisplay=document.getElementById("discountAmountDisplay");if(discountRow)discountRow.style.display=discountAmount>0?"flex":"none";if(discountDisplay)discountDisplay.textContent="− "+money(discountAmount);
 const intl=selectedShippingCountry(),subtotalEl=document.getElementById("subtotal"),grandtotalEl=document.getElementById("grandtotal"),feeEl=document.getElementById("deliveryFeeDisplay"),areaEl=document.getElementById("customerArea"),chosenArea=(settings.delivery_areas||[]).find(function(x){return x.name.toLocaleLowerCase()===areaEl?.value.trim().toLocaleLowerCase()&&x.active!==false;}),fallbackArea=(settings.delivery_areas||[]).find(function(x){return /دیگر شہر|other city/i.test(x.name)&&x.active!==false;}),baseFee=intl?Number(intl.shipping_fee||0):(chosenArea?Number(chosenArea.fee||0):Number(fallbackArea?.fee??settings.fee??250)),currentFee=intl?baseFee:getCheckoutDeliveryFee(baseFee),currency=intl?.currency||"PKR",rate=intl?Number(intl.rate_pkr):1,localSub=intl?sub/rate:sub,localFee=intl?currentFee/rate:currentFee,localDiscount=intl?discountAmount/rate:discountAmount,fmt=function(n){return currency+" "+Number(n||0).toLocaleString(undefined,{maximumFractionDigits:2});};if(subtotalEl)subtotalEl.textContent=intl?fmt(localSub)+" (PKR "+sub.toLocaleString("en-PK")+")":money(sub);if(grandtotalEl)grandtotalEl.textContent=intl?fmt(localSub-localDiscount+localFee):money(sub-discountAmount+currentFee);if(discountDisplay)discountDisplay.textContent="− "+(intl?fmt(localDiscount):money(discountAmount));if(feeEl)feeEl.textContent=intl?fmt(localFee):money(currentFee);else{const totals=document.querySelectorAll("#cartModal .total");if(totals.length>1){const feeValue=totals[1].querySelector("b");if(feeValue)feeValue.textContent=intl?fmt(localFee):money(currentFee);}}renderCustomerPaymentOptions();renderCheckoutOfferNotice();
}
function changeQty(id,d){let p=products.find(function(x){return x.id===id});cart[id]=(cart[id]||0)+d;if(cart[id]<=0)delete cart[id];else if(p&&cart[id]>p.stock)cart[id]=p.stock;saveCart();updateCount();renderCart()}
function closeModal(id){document.getElementById(id).classList.remove("show")}
// Referral click is recorded by Supabase so the 30-day window cannot be reset by editing browser storage.
let affiliateReferralCapture = Promise.resolve();
async function captureAffiliateReferral(){
 try{
  const params=new URLSearchParams(window.location.search);
  if(!params.has("ref"))return;
  // A new referral URL replaces any previously stored partner attribution.
  localStorage.removeItem("lr_affiliate_referral");
  const code=(params.get("ref")||"").trim().toUpperCase();
  if(!/^LR[A-F0-9]{8}$/.test(code)||!db)return;
  const {data,error}=await db.rpc("record_affiliate_referral_click",{requested_code:code});
  if(error||!data)return;
  localStorage.setItem("lr_affiliate_referral",JSON.stringify({token:data,code:code}));
 }catch(e){console.warn("Affiliate referral capture unavailable:",e);}
}
async function getAffiliateReferralForOrder(){
 try{
  await affiliateReferralCapture;
  const saved=JSON.parse(localStorage.getItem("lr_affiliate_referral")||"null");
  if(!saved||!/^LR[A-F0-9]{8}$/.test(saved.code||"")||!/^[0-9a-f-]{36}$/i.test(saved.token||""))return {};
  return {affiliate_code:saved.code,affiliate_referral_token:saved.token};
 }catch(e){return {};}
}

async function submitOrder(ev){
 if(ev){ev.preventDefault();ev.stopPropagation();}
 const btn=document.getElementById("submitOrderBtn");
 const note=document.getElementById("checkoutNote");
 const modal=document.getElementById("cartModal");
 if(!btn||!modal)return;
 if(btn.dataset.busy==="1")return;
 const showError=function(message){
  if(note){note.style.display="block";note.textContent=message;note.style.color="#a33";}
  modal.classList.add("show");
  btn.disabled=false;btn.dataset.busy="0";btn.textContent="آرڈر دوبارہ کنفرم کریں";
 };
 try{
  const selected=Object.entries(cart).filter(function(x){return Number(x[1])>0}).map(function(x){
   const p=products.find(function(y){return y.id===x[0]});
   return p?{product_id:p.id,name:p.name,quantity:Number(x[1]),unit_price:Number(p.price),line_total:Number(p.price)*Number(x[1])}:null;
  }).filter(Boolean);
  if(!selected.length)return alert("براہ کرم پہلے کارٹ میں پروڈکٹ شامل کریں۔");
  const name=document.getElementById("customerName").value.trim();
  const phone=document.getElementById("customerPhone").value.trim();
  const area=document.getElementById("customerArea").value.trim();
  const address=document.getElementById("customerAddress").value.trim();
  if(!name||!phone||!address)return alert("براہ کرم نام، موبائل نمبر اور مکمل پتہ درج کریں۔");
  if(!area)return alert("براہ کرم شہر / علاقہ درج کریں۔");const intl=selectedShippingCountry();if(document.getElementById("shippingCountry")?.value!=="Pakistan"&&!intl)return alert("منتخب ملک کی انٹرنیشنل ڈیلیوری فی الحال فعال نہیں۔");const deliveryArea=intl?null:((settings.delivery_areas||[]).find(function(x){return x.name.toLocaleLowerCase()===area.toLocaleLowerCase()&&x.active!==false;})||(settings.delivery_areas||[]).find(function(x){return /دیگر شہر|other city/i.test(x.name)&&x.active!==false;}));
  const subtotal=selected.reduce(function(s,x){return s+x.line_total},0);
  const baseDeliveryFee=intl?Number(intl.shipping_fee||0):Number(deliveryArea?.fee??settings.fee??250),deliveryFee=intl?baseDeliveryFee:getCheckoutDeliveryFee(baseDeliveryFee),discountAmount=calculateDiscount(subtotal);const total=subtotal-discountAmount+deliveryFee,currency=intl?.currency||"PKR",rate=intl?Number(intl.rate_pkr):1,subtotalCurrency=intl?subtotal/rate:subtotal,deliveryFeeCurrency=intl?deliveryFee/rate:deliveryFee,totalCurrency=subtotalCurrency-(discountAmount/rate)+deliveryFeeCurrency;
  const method=document.getElementById("payment").value;if(intl&&method!=="online")return alert("انٹرنیشنل آرڈر کے لیے فی الحال آن لائن / بینک ٹرانسفر منتخب کریں۔");
  const reference=document.getElementById("paymentReference")?.value.trim()||"";
  const accounts=Array.isArray(settings.payment_accounts)?settings.payment_accounts:[];
  const account=accounts[Number(document.getElementById("paymentAccount")?.value||0)];
  const receiptFile=document.getElementById("paymentReceipt")?.files?.[0]||null;if(method==="online"&&(!account||!reference||!receiptFile))return alert("آن لائن ادائیگی کے لیے اکاؤنٹ، ٹرانزیکشن ریفرنس اور رسید کی تصویر تینوں لازمی ہیں۔");if(method==="online"&&receiptFile&&(!["image/jpeg","image/png","image/webp"].includes(receiptFile.type)||receiptFile.size>5*1024*1024))return alert("رسید JPG، PNG یا WEBP تصویر ہو اور سائز 5 MB سے کم ہو۔");
  if(!db)return showError("اسٹور سرور سے رابطہ نہیں ہو رہا۔ انٹرنیٹ چیک کرکے دوبارہ کوشش کریں۔");
  btn.disabled=true;btn.dataset.busy="1";btn.textContent="آرڈر محفوظ ہو رہا ہے…";
  if(note){note.style.display="block";note.style.color="";note.textContent="براہ کرم انتظار کریں، آپ کا آرڈر محفوظ کیا جا رہا ہے۔";}
  let receiptPath="";if(method==="online"){const ext=receiptFile.name.split(".").pop().toLowerCase();receiptPath="receipts/"+Date.now()+"-"+crypto.randomUUID()+"."+ext;const upload=await db.storage.from("payment-receipts").upload(receiptPath,receiptFile,{contentType:receiptFile.type,upsert:false});if(upload.error)return showError("رسید اپلوڈ نہیں ہوئی: "+upload.error.message);}
  const affiliateReferral=await getAffiliateReferralForOrder();
  const payload={...affiliateReferral,customer_language:(document.documentElement.lang==="en"?"en":"ur"),customer_name:name,phone:phone,area:area,address:address,items:selected,subtotal:subtotal,discount_code:appliedDiscount?.code||null,discount_amount:discountAmount,delivery_fee:deliveryFee,total:total,status:"pending",payment_method:method,payment_status:method==="online"?"pending_verification":"unpaid",payment_reference:method==="online"?(account.service+" | "+account.number+" | "+reference):"",payment_receipt_path:receiptPath||null,shipping_country:intl?intl.country:"Pakistan",currency_code:currency,exchange_rate_pkr:rate,subtotal_currency:subtotalCurrency,delivery_fee_currency:deliveryFeeCurrency,total_currency:totalCurrency};
  const result=await db.from("store_orders").insert(payload);
  if(result.error){console.error("Order insert failed:",result.error);return showError("آرڈر محفوظ نہیں ہوا: "+(result.error.message||"سرور کی خرابی")+". آپ کی معلومات اسی اسکرین پر موجود ہیں؛ دوبارہ کوشش کریں۔");}
  const msg="السلام علیکم، میرا LIBAAS E RAAHAT کا آرڈر ہے۔\nملک: "+(intl?intl.country:"Pakistan")+"\nنام: "+name+"\nموبائل: "+phone+"\nشہر / علاقہ: "+area+"\nپتہ: "+address+"\n\n"+selected.map(function(x){return x.name+" × "+x.quantity+" = "+x.line_total+" PKR"}).join("\n")+"\nسب ٹوٹل: "+subtotal+" PKR"+(discountAmount?"\nڈسکاؤنٹ ("+(appliedDiscount?.code||"")+"): -"+discountAmount+" PKR":"")+"\nڈیلیوری: "+(intl?currency+" "+deliveryFeeCurrency:deliveryFee+" PKR")+"\nکل رقم: "+(intl?currency+" "+totalCurrency+" (تقریباً "+total+" PKR)":total+" PKR")+"\nادائیگی: "+(method==="online"?"آن لائن — "+account.service+" "+account.number+" — ریفرنس: "+reference:"کیش آن ڈیلیوری")+"\nشکریہ۔";
  const was=Array.isArray(settings.was)?settings.was:[];
  const chosenIndex=Number(settings.order_whatsapp_index||0);const chosenNumber=String(was[chosenIndex]||was[0]||"").replace(/\D/g,"").replace(/^0/,"92");
  const waUrl=chosenNumber?"https://wa.me/"+chosenNumber+"?text="+encodeURIComponent(msg):"";
  appliedDiscount=null;cart={};saveCart();updateCount();
  document.querySelectorAll("#cartModal .total,#cartModal .field").forEach(function(x){x.style.display="none";});
  btn.style.display="none";if(note)note.style.display="none";
  document.getElementById("cartItems").innerHTML='<div class="admin-note" style="text-align:center;padding:22px"><div style="font-size:42px">✓</div><h2>آپ کا آرڈر موصول ہوگیا!</h2><p>محترم '+esc(name)+' صاحب/صاحبہ، لباسِ راحت سے خریداری کرنے کا دل سے شکریہ۔ اللہ تعالیٰ آپ کے رزق اور خوشیوں میں برکت عطا فرمائے۔ آپ کا اعتماد ہمارے لیے قیمتی ہے۔</p><p><b>آپ کا آرڈر کامیابی سے موصول ہوگیا ہے۔</b></p><p><b>کل رقم: '+money(total)+'</b></p>'+(waUrl?'<a class="wide" style="display:block;text-decoration:none;text-align:center;margin-top:14px" href="'+waUrl+'" target="_blank" rel="noopener">واٹس ایپ پر آرڈر کی تفصیل بھیجیں</a>':'')+'<button type="button" class="wide" style="margin-top:12px" onclick="closeModal(\'cartModal\')">خریداری جاری رکھیں</button></div>';
  modal.classList.add("show");
  const successNote=document.createElement("p");successNote.style.cssText="text-align:center;margin:12px 0;color:#6b625c";successNote.textContent="چند لمحوں میں آپ دوبارہ کلیکشن دیکھ سکیں گے…";document.getElementById("cartItems").appendChild(successNote);
  window.setTimeout(function(){window.location.reload();},7000);
 }catch(err){
  console.error("Order submit exception:",err);
  showError("آرڈر بھیجتے وقت مسئلہ پیش آیا: "+(err&&err.message?err.message:"نامعلوم خرابی")+". صفحہ بند نہ کریں، دوبارہ کوشش کریں۔");
 }
}

function openHelpCenter(){document.getElementById("feedbackModal").classList.add("show")}
function openHelpWhatsApp(reason){
 const was=Array.isArray(settings.was)?settings.was:[];const num=String(was[0]||settings.wa||"").replace(/\D/g,"").replace(/^0/,"92");
 if(!num){alert("ہیلپ سینٹر کا واٹس ایپ نمبر ابھی ایڈمن سیٹنگز میں شامل نہیں۔");return}
 const msg="السلام علیکم، لباسِ راحت ہیلپ سینٹر سے رابطہ کر رہا/رہی ہوں۔\n"+reason+"\nآرڈر نمبر (اگر ہو): ";
 window.open("https://wa.me/"+num+"?text="+encodeURIComponent(msg),"_blank","noopener");
}
let newsletterSubscribers=[];
let newsletterSelectedIds=[];
let newsletterEmailBatchOffset=0;
async function submitNewsletter(event){
 if(event){event.preventDefault();event.stopPropagation();}
 const status=document.getElementById("newsletterStatus"),btn=document.getElementById("newsletterSubmitBtn");
 const name=document.getElementById("newsletterName").value.trim(),email=document.getElementById("newsletterEmail").value.trim().toLowerCase();
 if(document.getElementById("newsletterWebsite").value.trim())return;
 if(!document.getElementById("newsletterConsent").checked){status.textContent="براہ کرم ای میل اپ ڈیٹس کے لیے اپنی رضامندی دیں۔";return;}
 if(!email||!/^\S+@\S+\.\S+$/.test(email)){status.textContent="درست ای میل ایڈریس درج کریں۔";return;}
 if(!db){status.textContent="سرور سے رابطہ نہیں ہو رہا۔ انٹرنیٹ چیک کرکے دوبارہ کوشش کریں۔";return;}
 btn.disabled=true;btn.textContent="محفوظ ہو رہا ہے…";status.textContent="";
 try{
  const result=await db.from("newsletter_subscribers").insert({name:name||null,email:email});
  if(result.error){if(result.error.code==="23505"){status.textContent="یہ ای میل پہلے ہی ہماری فہرست میں شامل ہے۔ شکریہ!";return;}throw result.error;}
  status.textContent="شکریہ! آپ کا ای میل لباسِ راحت کی فہرست میں شامل ہوگیا ہے۔";
  document.getElementById("newsletterName").value="";document.getElementById("newsletterEmail").value="";document.getElementById("newsletterConsent").checked=false;
 }catch(e){console.error("Newsletter subscribe:",e);status.textContent="ابھی سبسکرپشن محفوظ نہیں ہو سکی۔ براہ کرم کچھ دیر بعد دوبارہ کوشش کریں۔";}
 finally{btn.disabled=false;btn.textContent="سبسکرائب کریں ✦";}
}
async function renderAdminNewsletterCount(){const badge=document.getElementById("newsletterCount");if(!badge||!currentAdminUser)return;const r=await db.from("newsletter_subscribers").select("id",{count:"exact",head:true});if(r.error){badge.textContent="!";console.warn("Newsletter count:",r.error.message);return;}badge.textContent=String(r.count||0);}
async function renderAdminNewsletter(){
 const el=document.getElementById("adminNewsletterList"),status=document.getElementById("newsletterAdminStatus");if(!el||!currentAdminUser)return;
 if(status)status.textContent="محفوظ ای میلز کی فہرست لوڈ ہو رہی ہے…";
 const r=await db.from("newsletter_subscribers").select("id,name,email,created_at").order("created_at",{ascending:false}).limit(2000);
 if(r.error){if(status)status.textContent="فہرست لوڈ نہیں ہوئی: "+r.error.message;return;}
 newsletterSubscribers=r.data||[];
 const validIds=new Set(newsletterSubscribers.map(function(x){return x.id;}));
 newsletterSelectedIds=newsletterSelectedIds.filter(function(id){return validIds.has(id);});
 el.innerHTML=newsletterSubscribers.map(function(x){const checked=newsletterSelectedIds.includes(x.id)?" checked":"";return '<div class="admin-item" style="display:flex;align-items:center;gap:10px"><input type="checkbox" aria-label="ای میل منتخب کریں"'+checked+' onchange="toggleNewsletterSubscriber(\''+esc(x.id)+'\',this.checked)" style="width:20px;height:20px;flex:0 0 auto"><span style="min-width:0;overflow-wrap:anywhere"><b>'+esc(x.email)+'</b><br><small>'+esc(x.name||"نام درج نہیں")+' · '+esc(x.created_at?new Date(x.created_at).toLocaleString("ur-PK"):"")+'</small></span></div>';}).join("")||'<p class="muted">ویب سائٹ پر ابھی کوئی ای میل محفوظ نہیں ہے۔ پہلے فہرست میں ای میل سبسکرائب ہونے کی تصدیق کریں۔</p>';
 updateNewsletterSelectionUI();
 if(status)status.textContent="ویب سائٹ میں کل "+newsletterSubscribers.length+" ای میلز محفوظ ہیں۔ بھیجنے کے لیے مطلوبہ ای میلز منتخب کریں۔";
}
function toggleNewsletterSubscriber(id,checked){
 if(checked){if(!newsletterSelectedIds.includes(id))newsletterSelectedIds.push(id);}
 else{newsletterSelectedIds=newsletterSelectedIds.filter(function(x){return x!==id;});}
 updateNewsletterSelectionUI();
}
function toggleAllNewsletterSubscribers(checked){
 newsletterSelectedIds=checked?newsletterSubscribers.map(function(x){return x.id;}):[];
 const el=document.getElementById("adminNewsletterList");
 if(el)el.querySelectorAll('input[type="checkbox"]').forEach(function(box){box.checked=checked;});
 updateNewsletterSelectionUI();
}
function updateNewsletterSelectionUI(){
 const count=document.getElementById("newsletterSelectedCount");
 if(count)count.textContent=newsletterSelectedIds.length+" منتخب";
 const all=document.getElementById("newsletterSelectAll");
 if(all){all.checked=newsletterSubscribers.length>0&&newsletterSelectedIds.length===newsletterSubscribers.length;all.indeterminate=newsletterSelectedIds.length>0&&newsletterSelectedIds.length<newsletterSubscribers.length;}
 const btn=document.getElementById("newsletterCampaignButton");
 if(btn)btn.textContent="منتخب ای میلز کو Gmail میں تیار کریں (اگلے 25)";
}
function downloadNewsletterCsv(){
 if(!newsletterSubscribers.length)return alert("پہلے ای میل سبسکرائبرز کی فہرست تازہ کریں۔");
 const quote=function(v){return '"'+String(v??"").replace(/"/g,'""')+'"';};
 const csv="Name,Email,Joined\n"+newsletterSubscribers.map(function(x){return [quote(x.name),quote(x.email),quote(x.created_at)].join(",");}).join("\n");
 const blob=new Blob(["\ufeff",csv],{type:"text/csv;charset=utf-8;"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="Libaas-E-Raahat-Email-Subscribers.csv";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
}
async function submitCustomerFeedback(){
 const name=document.getElementById("feedbackName").value.trim(),phone=document.getElementById("feedbackPhone").value.trim(),order=document.getElementById("feedbackOrder").value.trim(),category=document.getElementById("feedbackCategory").value,message=document.getElementById("feedbackMessage").value.trim(),rating=document.getElementById("feedbackRating").value,btn=document.getElementById("sendFeedbackBtn"),status=document.getElementById("feedbackStatus");
 if(!name||!phone||message.length<5){status.textContent="براہ کرم نام، موبائل نمبر اور کم از کم پانچ حروف پر مشتمل پیغام درج کریں۔";return}
 if(!db){status.textContent="سرور سے رابطہ نہیں ہو رہا۔ انٹرنیٹ چیک کریں۔";return}
 btn.disabled=true;btn.textContent="محفوظ ہو رہا ہے…";
 try{
  const r=await db.from("customer_feedback").insert({customer_name:name,phone:phone,order_no:order||null,category:category,message:message,rating:rating?Number(rating):null});
  if(r.error)throw r.error;
  status.textContent="آپ کا فیڈبیک کامیابی سے موصول ہوگیا۔ لباسِ راحت کو اپنی رائے دینے کا شکریہ!";
  document.getElementById("feedbackMessage").value="";document.getElementById("feedbackOrder").value="";document.getElementById("feedbackRating").value="";
 }catch(e){console.error("Feedback submit:",e);status.textContent="فیڈبیک محفوظ نہیں ہو سکا: "+(e.message||"سرور کی خرابی")}
 finally{btn.disabled=false;btn.textContent="فیڈبیک جمع کریں"}
}
async function renderAdminFeedback(){
 const el=document.getElementById("adminFeedbackList");if(!el)return;
 const r=await db.from("customer_feedback").select("*").order("created_at",{ascending:false}).limit(200);
 if(r.error){el.textContent="فیڈبیک لوڈ نہیں ہوا: "+r.error.message;return}
 const rows=r.data||[],fresh=rows.filter(x=>x.status==="new").length,b=document.getElementById("newFeedbackCount");if(b)b.textContent=fresh;
 el.innerHTML=rows.map(function(x){
  const date=x.created_at?new Date(x.created_at).toLocaleString("ur-PK"):"";
  return '<div class="feedback-card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>'+esc(x.category)+' · '+esc(x.customer_name)+'</b><small class="muted">'+esc(date)+'</small></div><p style="margin:7px 0;line-height:1.9">'+esc(x.message)+'</p><div class="muted">فون: '+esc(x.phone)+' · آرڈر: '+esc(x.order_no||"درج نہیں")+' · ریٹنگ: '+(x.rating?("★".repeat(Number(x.rating))):"نہیں دی")+'</div><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px"><span class="muted">اسٹیٹس:</span><select class="feedback-status" aria-label="فیڈبیک اسٹیٹس" onchange="updateFeedbackStatus(\''+x.id+'\',this.value)"><option value="new" '+(x.status==="new"?"selected":"")+'>نیا</option><option value="reviewing" '+(x.status==="reviewing"?"selected":"")+'>زیرِ غور</option><option value="resolved" '+(x.status==="resolved"?"selected":"")+'>حل شدہ</option></select></div></div>';
 }).join("")||'<p class="muted">ابھی کوئی فیڈبیک یا شکایت موصول نہیں ہوئی۔</p>';
}
async function updateFeedbackStatus(id,status){
 if(!["new","reviewing","resolved"].includes(status))return;
 const r=await db.from("customer_feedback").update({status:status}).eq("id",id).select("id,status").maybeSingle();
 if(r.error||!r.data){alert("فیڈبیک اسٹیٹس محفوظ نہیں ہوا: "+(r.error?.message||"اجازت چیک کریں"));await renderAdminFeedback();return}
 await renderAdminFeedback();
}
function toggleHeaderSearch(){const box=document.querySelector(".search-top"),input=document.getElementById("storeProductSearch");if(!box||!input)return;box.classList.toggle("mobile-search-open");if(box.classList.contains("mobile-search-open")){setTimeout(()=>input.focus(),50)}}
function toggleHeaderSearch(){
 const box=document.getElementById("headerSearchBox");
 const input=document.getElementById("storeProductSearch");
 const button=document.querySelector(".header-search-toggle");
 if(!box||!input)return;
 const opened=box.classList.toggle("search-open");
 if(button){button.setAttribute("aria-expanded",String(opened));button.setAttribute("aria-label",opened?"تلاش بند کریں":"تلاش کھولیں");}
 if(opened){input.focus();}else{input.value="";searchStoreProducts("");}
}
function toggleStoreMenu(){const menu=document.getElementById("storeMenu"),btn=document.getElementById("storeMenuToggle");if(!menu||!btn)return;const opening=menu.classList.contains("hidden");menu.classList.toggle("hidden",!opening);btn.setAttribute("aria-expanded",opening?"true":"false")}
function closeStoreMenu(){const menu=document.getElementById("storeMenu"),btn=document.getElementById("storeMenuToggle");if(menu)menu.classList.add("hidden");if(btn)btn.setAttribute("aria-expanded","false")}
function openAdmin(){document.getElementById("adminModal").classList.add("show");document.getElementById("adminLogin").classList.remove("hidden");document.getElementById("adminPanel").classList.add("hidden")}
let secretAdminTapCount=0,secretAdminTapTimer=null;
function handleSecretAdminTap(event){
 if(event)event.preventDefault();
 secretAdminTapCount++;
 if(secretAdminTapTimer)clearTimeout(secretAdminTapTimer);
 if(secretAdminTapCount>=5){secretAdminTapCount=0;secretAdminTapTimer=null;closeStoreMenu();openAdmin();return;}
 secretAdminTapTimer=setTimeout(function(){secretAdminTapCount=0;secretAdminTapTimer=null;},1800);
}
async function refreshAdminNav(){
 const btn=document.getElementById("adminNavBtn");
 if(btn)btn.classList.add("hidden");
}
async function createAdminAccount(){
 let email=document.getElementById("adminEmail").value.trim(),password=document.getElementById("adminPassword").value;
 if(!email||password.length<8)return alert("درست ای میل اور کم از کم 8 حروف کا پاس ورڈ درج کریں۔");
 let r=await db.auth.signUp({email:email,password:password,options:{emailRedirectTo:"https://maqboolahmed241.github.io/libaas-e-rahat-store/"}});
 if(r.error)return alert("اکاؤنٹ نہیں بن سکا: "+r.error.message);
 if(r.data.session){currentAdminUser=r.data.user;return await finishAdminLogin()}
 alert("اکاؤنٹ کی درخواست بن گئی۔ اپنی ای میل میں تصدیقی لنک کھولیں، پھر اسی ای میل اور پاس ورڈ سے لاگ اِن کریں۔ پہلا تصدیق شدہ اکاؤنٹ مرکزی مالک بن سکے گا۔");
}
async function loginAdmin(){
 let email=document.getElementById("adminEmail").value.trim(),password=document.getElementById("adminPassword").value;
 if(!email||!password)return alert("ای میل اور پاس ورڈ درج کریں۔");
 let result=await db.auth.signInWithPassword({email:email,password:password});
 if(result.error)return alert("لاگ اِن نہیں ہو سکا۔ ای میل/پاس ورڈ چیک کریں؛ نئے اکاؤنٹ کی ای میل پہلے تصدیق کریں۔");
 currentAdminUser=result.data.user;await finishAdminLogin();
}
async function finishAdminLogin(){
 if(!currentAdminUser)return;
 let claim=await db.rpc("claim_store_owner");
 if(claim.error)console.warn("Owner claim:",claim.error.message);
 let check=await db.from("store_admins").select("user_id,role,email").eq("user_id",currentAdminUser.id).maybeSingle();
 if(check.error)return alert("ایڈمن اجازت چیک نہیں ہو سکی: "+check.error.message);
 if(!check.data){document.getElementById("accessRequest").classList.remove("hidden");return alert("اکاؤنٹ بن گیا ہے، لیکن ابھی مالک نے ایڈمن اجازت نہیں دی۔")}
 currentAdminRole=check.data.role||"admin";
 document.getElementById("adminLogin").classList.add("hidden");document.getElementById("adminPanel").classList.remove("hidden");
 let tb=document.querySelector('.admin-tabs button[onclick*="teamTab"]');if(tb)tb.classList.toggle("hidden",currentAdminRole!=="owner");
 await renderAdminProducts();await renderAdminOrders();await renderAdminFeedback();await loadAdminSettings();await renderAdminNotifications();await subscribeAdminNotifications();await renderVisitorStats();await renderAdminNewsletterCount();
 if(currentAdminRole==="owner")await renderAdminTeam();
}
async function inviteAdmin(){
 if(currentAdminRole!=="owner")return alert("صرف مرکزی مالک ایڈمن شامل کر سکتا ہے۔");
 let email=document.getElementById("inviteEmail").value.trim();if(!email)return alert("ای میل درج کریں۔");
 let r=await db.rpc("invite_store_admin",{target_email:email});
 if(r.error)return alert("ایڈمن شامل نہیں ہوا: "+r.error.message);
 document.getElementById("inviteEmail").value="";await renderAdminTeam();
 alert(r.data==="admin_added"?"ایڈمن کامیابی سے شامل ہوگیا۔":"ای میل محفوظ ہوگئی۔ اس شخص کو اسی ای میل سے اکاؤنٹ بنا کر تصدیق کرنے کو کہیں؛ پھر اسے ایڈمن اجازت خود مل جائے گی۔");
}
async function renderAdminTeam(){
 let el=document.getElementById("adminTeamList");if(!el)return;
 let r=await db.from("store_admins").select("user_id,email,role,created_at").order("created_at",{ascending:true});
 if(r.error){el.textContent="ایڈمن لسٹ لوڈ نہیں ہوئی: "+r.error.message;return}
 el.innerHTML=(r.data||[]).map(function(x){return '<div class="admin-item"><span><b>'+esc(x.email||"ای میل دستیاب نہیں")+'</b><br><small>'+(x.role==="owner"?"مرکزی مالک":"ایڈمن")+'</small></span>'+(x.role==="admin"?'<button class="smallbtn danger" onclick="removeAdmin(&quot;'+x.user_id+'&quot;)">ہٹائیں</button>':'')+'</div>'}).join("")||'<p class="muted">ابھی کوئی ایڈمن نہیں۔</p>';
 await renderAdminRequests();
}
async function removeAdmin(uid){
 if(currentAdminRole!=="owner")return alert("صرف مرکزی مالک ایڈمن ہٹا سکتا ہے۔");
 if(!confirm("کیا اس ایڈمن کی اجازت ختم کرنی ہے؟"))return;
 let r=await db.rpc("remove_store_admin",{target_user_id:uid});
 if(r.error)return alert("ایڈمن نہیں ہٹایا جا سکا: "+r.error.message);
 await renderAdminTeam();alert("ایڈمن کی اجازت ختم ہوگئی۔");
}
async function requestAdminAccess(){
 if(!currentAdminUser)return alert("پہلے اکاؤنٹ بنائیں یا لاگ اِن کریں۔");
 let r=await db.from("admin_access_requests").insert({user_id:currentAdminUser.id,email:currentAdminUser.email,status:"pending"});
 if(r.error){if(r.error.code==="23505")return alert("آپ کی درخواست پہلے ہی بھیجی جا چکی ہے۔ مالک سے منظوری لیں۔");return alert("درخواست نہیں بھیجی جا سکی: "+r.error.message)}
 alert("درخواست محفوظ ہوگئی۔ مالک کے منظور کرنے کے بعد دوبارہ لاگ اِن کریں۔");
}
async function loadAdminSettings(){
 await loadHomeScreenVideoStatus();
 let r=await db.from("store_settings").select("*").eq("id",1).maybeSingle();
 if(r.error)return alert("سیٹنگز لوڈ نہیں ہو سکیں: "+r.error.message);
 let nums=r.data?.whatsapp_numbers||(r.data?.whatsapp_number?[r.data.whatsapp_number]:[]);
  renderSocialLinkEditors(r.data?.social_links||[]);
  const orderSel=document.getElementById("orderWhatsAppIndex");if(orderSel){orderSel.value=String(r.data?.order_whatsapp_index??0);Array.from(orderSel.options).forEach(function(o){const i=Number(o.value);o.disabled=!nums[i];o.textContent="نمبر "+(i+1)+(nums[i]?" — "+nums[i]:" — درج نہیں");});}
 document.getElementById("topNoticeInput").value=r.data?.top_notice||"🇵🇰 لباسِ راحت — پاکستان بھر میں ڈیلیوری دستیاب ہے | آپ کا پسندیدہ لباس، آپ کی دہلیز تک";document.getElementById("showContact").checked=r.data?.show_contact!==false;
 document.getElementById("waNumber1").value=nums[0]||"";
 document.getElementById("waNumber2").value=nums[1]||"";
 document.getElementById("waNumber3").value=nums[2]||"";
 const visibility=r.data?.whatsapp_visibility||[true,true,true];[1,2,3].forEach(function(n){const cb=document.getElementById("waVisible"+n);if(cb)cb.checked=visibility[n-1]!==false;});
 settings.delivery_areas=Array.isArray(r.data?.delivery_areas)&&r.data.delivery_areas.length?r.data.delivery_areas:[{name:"دیگر شہر (Other City)",fee:r.data?.delivery_fee??250,active:true}];renderDeliveryAreaEditors();settings.payment_accounts=Array.isArray(r.data?.payment_accounts)?r.data.payment_accounts:[];renderPaymentAccountEditors();settings.international_shipping=r.data?.international_shipping||{enabled:false,base_currency:"PKR",countries:[]};const discountConfig=settings.international_shipping.discount_code||{};document.getElementById("discountCodeEnabled").checked=discountConfig.enabled===true;document.getElementById("discountCodeValue").value=String(discountConfig.value||"");document.getElementById("discountCodeText").value=discountConfig.code||"";document.getElementById("discountCodeType").value=discountConfig.type==="fixed"?"fixed":"percent";const freeOffer=settings.international_shipping.free_delivery_offer||{enabled:true,message:"بینک ٹرانسفر، جاز کیش اور ایزی پیسہ پر فری ڈیلیوری"};document.getElementById("freeDeliveryEnabled").checked=freeOffer.enabled!==false;document.getElementById("freeDeliveryMessage").value=freeOffer.message||"بینک ٹرانسفر، جاز کیش اور ایزی پیسہ پر فری ڈیلیوری";const methods=Array.isArray(freeOffer.methods)?freeOffer.methods:["bank","jazzcash","easypaisa"];["bank","jazzcash","easypaisa"].forEach(function(m){const cb=document.getElementById("freeDeliveryMethod_"+m);if(cb)cb.checked=methods.includes(m);});renderInternationalCountryEditors();
}
async function renderAdminRequests(){
 let el=document.getElementById("adminRequests");
 let r=await db.from("admin_access_requests").select("*").eq("status","pending").order("created_at",{ascending:true});
 if(r.error){el.textContent="درخواستیں لوڈ نہیں ہو سکیں: "+r.error.message;return}
  el.innerHTML=(r.data||[]).map(function(x){return '<div class="admin-item"><span><b>'+esc(x.email)+'</b><br><small>نئی ایڈمن درخواست</small></span><button class="smallbtn" onclick="approveAdmin(&quot;'+x.user_id+'&quot;)">منظور کریں</button></div>'}).join("")||'<p class="muted">کوئی نئی درخواست نہیں۔</p>';
}
async function approveAdmin(uid){
 if(!confirm("کیا اس شخص کو اسٹور ایڈمن کی اجازت دینی ہے؟"))return;
 let r=await db.rpc("approve_store_admin_request",{target_user_id:uid});
 if(r.error)return alert("اجازت منظور نہیں ہوئی: "+r.error.message);
 await renderAdminRequests();alert("ایڈمن اجازت منظور ہوگئی۔");
}

function openNewsletterGmailCampaign(){
 const status=document.getElementById("newsletterCampaignStatus");
 if(!currentAdminUser){if(status)status.textContent="پہلے مجاز ایڈمن اکاؤنٹ سے لاگ اِن کریں۔";return;}
 const selected=newsletterSubscribers.filter(function(x){return newsletterSelectedIds.includes(x.id);});
 if(!selected.length){if(status)status.textContent="پہلے فہرست میں موجود ای میلز کے آگے چیک باکس لگا کر مطلوبہ گاہک منتخب کریں۔";return;}
 const total=selected.length,batchSize=25,start=newsletterEmailBatchOffset;
 const batch=selected.slice(start,start+batchSize);
 if(!batch.length){newsletterEmailBatchOffset=0;if(status)status.textContent="منتخب ای میلز کے تمام گروپس تیار ہو چکے ہیں۔ دوبارہ شروع کرنے کے لیے بٹن دبائیں۔";return;}
 const recipients=batch.map(function(x){return String(x.email||"").trim().toLowerCase();}).filter(function(email){return /^\S+@\S+\.\S+$/.test(email);});
 if(!recipients.length){if(status)status.textContent="منتخب گروپ میں کوئی درست ای میل ایڈریس نہیں ملا۔";return;}
 const subject=document.getElementById("newsletterCampaignSubject").value.trim();
 const body=document.getElementById("newsletterCampaignBody").value.trim();
 if(!subject||!body){if(status)status.textContent="ای میل کا عنوان اور پیغام دونوں درج کریں۔";return;}
 const url="https://mail.google.com/mail/?"+new URLSearchParams({view:"cm",fs:"1",bcc:recipients.join(","),su:subject,body:body}).toString();
 const draft=window.open(url,"_blank");
 if(!draft){if(status)status.textContent="Gmail نہیں کھل سکا۔ Chrome میں اس ویب سائٹ کے پاپ اَپ کی اجازت دے کر دوبارہ کوشش کریں۔";return;}
 newsletterEmailBatchOffset=start+batch.length;
 const finished=newsletterEmailBatchOffset>=total;
 if(finished)newsletterEmailBatchOffset=0;
 if(status)status.textContent="منتخب ای میلز میں سے گروپ "+(Math.floor(start/batchSize)+1)+" تیار ہے: "+recipients.length+" وصول کنندگان BCC میں ہیں۔ Gmail میں تفصیل چیک کرکے خود Send دبائیں۔ "+(finished?"یہ آخری منتخب گروپ تھا۔":"اگلا گروپ تیار کرنے کے لیے واپس آکر یہی بٹن دوبارہ دبائیں۔")+" کل منتخب ای میلز: "+total+"۔";
}


async function loadAffiliateAdmin(){
 if(!["owner","admin"].includes(String(currentAdminRole||"").toLowerCase()))return;
 const status=document.getElementById("affAdminStatus");
 ["affAdminPartners","affAdminCommissions","affAdminPayouts"].forEach(id=>document.getElementById(id).textContent="لوڈ ہو رہا ہے…");
 const results=await Promise.all([
  db.from("affiliate_partners").select("*").order("created_at",{ascending:false}),
  db.from("affiliate_payout_requests").select("*").order("requested_at",{ascending:false}),
  db.from("affiliate_settings").select("*").eq("id",1).maybeSingle(),
  db.from("affiliate_commissions").select("*").order("created_at",{ascending:false}),
  db.from("store_settings").select("payment_accounts").eq("id",1).maybeSingle()
 ]);
 const err=results.find(x=>x.error);if(err){status.textContent="ریکارڈ لوڈ نہیں ہوئے: "+err.error.message;return;}
 const partners=results[0].data||[],payouts=results[1].data||[],setting=results[2].data,rows=results[3].data||[],settings=results[4].data||{};
 const eligible=rows.filter(c=>["available","paid"].includes(c.status));
 const fmt=n=>"PKR "+Number(n||0).toLocaleString("en-PK");
 document.getElementById("affAdminSales").textContent=fmt(eligible.reduce((n,c)=>n+Number(c.sale_amount_pkr||0),0));
 document.getElementById("affAdminCommission").textContent=fmt(eligible.reduce((n,c)=>n+Number(c.commission_amount_pkr||0),0));
 document.getElementById("affAdminPaid").textContent=fmt(rows.reduce((n,c)=>n+Number(c.amount_paid_pkr||0),0));
 document.getElementById("affAdminRate").value=setting?.commission_rate??5;
 document.getElementById("affiliatePendingCount").textContent=String(partners.filter(p=>p.status==="pending").length);
 document.getElementById("affAdminPartners").innerHTML=partners.length?partners.map(p=>'<div class="admin-item"><div><b>'+esc(p.full_name)+'</b> <span class="pill">'+esc(p.status)+'</span><br><small>'+esc(p.phone)+' • '+esc(p.payout_method)+' • '+esc(p.payout_account_name)+' • '+esc(p.payout_account_number)+' • '+esc(p.referral_code)+'</small></div><div class="row">'+(p.status!=="approved"?'<button class="smallbtn" onclick="reviewAffiliatePartner(\''+esc(p.user_id)+'\',\'approved\')">منظور کریں</button>':'')+(p.status!=="rejected"?'<button class="smallbtn" onclick="reviewAffiliatePartner(\''+esc(p.user_id)+'\',\'rejected\')">مسترد</button>':'')+(p.status!=="suspended"?'<button class="smallbtn danger" onclick="reviewAffiliatePartner(\''+esc(p.user_id)+'\',\'suspended\')">معطل</button>':'')+'</div></div>').join(""):"کوئی پارٹنر درخواست نہیں۔";
 document.getElementById("affAdminCommissions").innerHTML=rows.length?rows.map(c=>'<div class="admin-item"><div><b>'+esc(c.order_no||c.order_id||"آرڈر")+'</b><br><small>پارٹنر: '+esc(c.partner_id)+' • سیل: '+fmt(c.sale_amount_pkr)+' • کمیشن: '+fmt(c.commission_amount_pkr)+' • '+esc(c.status)+'</small></div></div>').join(""):"ابھی کوئی کمیشن ریکارڈ نہیں۔";
 document.getElementById("affAdminPayouts").innerHTML=payouts.length?payouts.map(p=>{
  const pid=esc(p.id),accounts=Array.isArray(settings.payment_accounts)?settings.payment_accounts:[];
  const opts=accounts.map((a,i)=>'<option value="'+i+'">'+esc(a.service||"اکاؤنٹ")+' • '+esc(a.holder||"")+' • '+esc(a.number||a.iban||"")+'</option>').join("");
  return \`<div class="admin-item" style="display:block">
   <div><b>\${fmt(p.amount_pkr)}</b> <span class="pill">\${esc(p.status)}</span><br><small>\${esc(p.payout_method)} • \${esc(p.account_name)} • \${esc(p.account_number)}</small></div>
   <div class="row">\${p.status==="pending"?'<button class="smallbtn" onclick="reviewAffiliatePayout(\\''+pid+'\\',\\'approved\\')">منظور</button><button class="smallbtn danger" onclick="reviewAffiliatePayout(\\''+pid+'\\',\\'rejected\\')">مسترد</button>':""}</div>
   \${p.status==="approved"?'<div class="field"><label>Transaction ID</label><input id="affTx_'+pid+'" placeholder="ٹرانزیکشن آئی ڈی"></div><div class="field"><label>ایڈمن کا ادائیگی اکاؤنٹ</label><select id="affPayAccount_'+pid+'">'+opts+'</select></div><div class="field"><label>ادائیگی کی رسید (تصویر یا PDF، زیادہ سے زیادہ 5MB)</label><input id="affReceipt_'+pid+'" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"></div><button class="smallbtn" onclick="markAffiliatePayoutPaid(\\''+pid+'\\')">رسید کے ساتھ ادا شدہ محفوظ کریں</button>':""}
   \${p.status==="paid"?'<p><small>Transaction ID: '+esc(p.payment_transaction_id||"درج نہیں")+'<br>ادائیگی اکاؤنٹ: '+esc(p.payment_account_service||"")+' • '+esc(p.payment_account_number||"")+'</small></p>'+(p.payment_receipt_path?'<button class="smallbtn" onclick="viewAffiliateReceipt(\\''+pid+'\\')">رسید دیکھیں</button>':""):""}
  </div>\`;
}).join(""):"کوئی ادائیگی درخواست نہیں۔";
 status.textContent="Affiliate ریکارڈ تازہ ہوگیا۔";
}
async function reviewAffiliatePartner(userId,status){
 if(!["owner","admin"].includes(String(currentAdminRole||"").toLowerCase()))return alert("اجازت نہیں۔");
 if(!confirm("پارٹنر کی حالت "+status+" کرنا چاہتے ہیں؟"))return;
 const r=await db.from("affiliate_partners").update({status:status,reviewed_at:new Date().toISOString(),reviewed_by:currentAdminUser.id}).eq("user_id",userId);
 if(r.error)return alert("محفوظ نہیں ہوا: "+r.error.message);await loadAffiliateAdmin();
}
async function markAffiliatePayoutPaid(id){
 if(!["owner","admin"].includes(String(currentAdminRole||"").toLowerCase()))return alert("اجازت نہیں۔");
 const tx=document.getElementById("affTx_"+id)?.value.trim(),sel=document.getElementById("affPayAccount_"+id),file=document.getElementById("affReceipt_"+id)?.files?.[0];
 if(!tx)return alert("Transaction ID درج کریں۔");
 if(!sel||!settings.payment_accounts?.[Number(sel.value)])return alert("ایڈمن کا ادائیگی اکاؤنٹ منتخب کریں۔");
 if(!file)return alert("ادائیگی کی رسید اپ لوڈ کریں۔");
 if(file.size>5*1024*1024||!["image/jpeg","image/png","image/webp","application/pdf"].includes(file.type))return alert("رسید JPG، PNG، WEBP یا PDF ہو اور 5MB سے کم ہو۔");
 const account=settings.payment_accounts[Number(sel.value)],ext=({"image/jpeg":"jpg","image/png":"png","image/webp":"webp","application/pdf":"pdf"})[file.type],path=id+"/"+Date.now()+"."+ext;
 const upload=await db.storage.from("affiliate-payment-receipts").upload(path,file,{contentType:file.type,upsert:false});
 if(upload.error)return alert("رسید اپ لوڈ نہیں ہوئی: "+upload.error.message);
 const patch={status:"paid",processed_at:new Date().toISOString(),processed_by:currentAdminUser.id,payment_transaction_id:tx,payment_account_service:account.service||"",payment_account_holder:account.holder||"",payment_account_number:account.number||account.iban||"",payment_receipt_path:path};
 const saved=await db.from("affiliate_payout_requests").update(patch).eq("id",id).eq("status","approved");
 if(saved.error){await db.storage.from("affiliate-payment-receipts").remove([path]);return alert("ادائیگی محفوظ نہیں ہوئی: "+saved.error.message);}
 alert("ادائیگی کی تفصیل اور رسید محفوظ ہوگئی۔");await loadAffiliateAdmin();
}
async function viewAffiliateReceipt(id){
 const r=await db.from("affiliate_payout_requests").select("payment_receipt_path").eq("id",id).maybeSingle();
 if(r.error||!r.data?.payment_receipt_path)return alert("رسید دستیاب نہیں۔");
 const s=await db.storage.from("affiliate-payment-receipts").createSignedUrl(r.data.payment_receipt_path,300);
 if(s.error)return alert("رسید نہیں کھل سکی: "+s.error.message);
 window.open(s.data.signedUrl,"_blank","noopener");
}
async function reviewAffiliatePayout(id,status){
 if(!["owner","admin"].includes(String(currentAdminRole||"").toLowerCase()))return alert("اجازت نہیں۔");
 if(!confirm("ادائیگی کی حالت "+status+" کرنا چاہتے ہیں؟ 'ادا کر دیا' صرف رقم بھیجنے کے بعد منتخب کریں۔"))return;
 const r=await db.from("affiliate_payout_requests").update({status:status,processed_at:new Date().toISOString(),processed_by:currentAdminUser.id}).eq("id",id);
 if(r.error)return alert("اپ ڈیٹ نہیں ہوا: "+r.error.message);await loadAffiliateAdmin();
}
async function saveAffiliateAdminRate(){
 if(!["owner","admin"].includes(String(currentAdminRole||"").toLowerCase()))return alert("اجازت نہیں۔");
 const rate=Number(document.getElementById("affAdminRate").value),msg=document.getElementById("affAdminRateMsg");
 if(!Number.isFinite(rate)||rate<0||rate>50){msg.textContent="شرح 0 سے 50 کے درمیان ہونی چاہیے۔";return;}
 const r=await db.from("affiliate_settings").update({commission_rate:rate,updated_at:new Date().toISOString(),updated_by:currentAdminUser.id}).eq("id",1);
 msg.textContent=r.error?"محفوظ نہیں ہوئی: "+r.error.message:"نئی شرح محفوظ ہوگئی؛ یہ نئے اہل آرڈرز پر لاگو ہوگی۔";
}
async function adminTab(id,b){const tabs=["productsTab","visitorStatsTab","storeStatsTab","settingsTab","ordersTab","notificationsTab","feedbackTab","teamTab","smsTab","emailTab","affiliateAdminTab"];const target=document.getElementById(id);if(!target||!tabs.includes(id)){console.error("Admin tab not found:",id);return}tabs.forEach(function(x){const el=document.getElementById(x);if(el)el.classList.add("hidden")});target.classList.remove("hidden");document.querySelectorAll(".admin-tabs .filter").forEach(function(x){x.classList.toggle("active",x===b)});try{if(id==="visitorStatsTab")await renderVisitorStats();else if(id==="storeStatsTab")await renderAdminStoreStats();else if(id==="settingsTab")await loadAdminSettings();else if(id==="ordersTab")await renderAdminOrders();else if(id==="smsTab")await loadSmsCustomers();else if(id==="notificationsTab")await renderAdminNotifications();else if(id==="teamTab")await renderAdminTeam();else if(id==="emailTab")await renderAdminNewsletter();else if(id==="productsTab")await renderAdminProducts();else if(id==="affiliateAdminTab")await loadAffiliateAdmin()}catch(e){console.error("Admin tab load failed:",id,e);const status=target.querySelector('[role="status"]');if(status)status.textContent="یہ حصہ لوڈ نہیں ہو سکا: "+(e.message||e);else{const msg=document.createElement("p");msg.className="muted";msg.textContent="یہ حصہ لوڈ نہیں ہو سکا: "+(e.message||e);target.prepend(msg)}}}
async function uploadProductImages(files){
 const urls=[];
 for(const file of files){
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5242880)throw new Error("ہر تصویر JPG، PNG یا WEBP ہو اور 5 MB سے کم ہو۔");
  const ext=file.name.split(".").pop().toLowerCase(),path=Date.now()+"-"+Math.random().toString(36).slice(2)+"."+ext;
  const up=await db.storage.from("product-images").upload(path,file,{contentType:file.type,upsert:false});
  if(up.error)throw new Error("تصویر اپ لوڈ نہیں ہوئی: "+up.error.message);
  urls.push(db.storage.from("product-images").getPublicUrl(path).data.publicUrl);
 }
 return urls;
}
async function addProduct(){
 let name=document.getElementById("newName").value.trim(),originalPrice=Number(document.getElementById("newPrice").value),discountedPrice=Number(document.getElementById("newDiscountedPrice").value||0),price=discountedPrice>0?discountedPrice:originalPrice,stock=Math.max(0,Number(document.getElementById("newStock").value)||0),category=document.getElementById("newCategory").value,description=document.getElementById("newDescription").value.trim(),files=Array.from(document.getElementById("newImage").files||[]);
 if(!name||originalPrice<=0||!Number.isFinite(originalPrice)|| (discountedPrice>0&&(!Number.isFinite(discountedPrice)||discountedPrice>=originalPrice)))return alert("پروڈکٹ کا نام، درست اصل قیمت اور اصل قیمت سے کم ڈسکاؤنٹ قیمت درج کریں۔");
 if(!files.length)return alert("براہ کرم سوٹ کی کم از کم ایک تصویر منتخب کریں۔");
 if(files.length>3)return alert("ایک سوٹ کی زیادہ سے زیادہ 3 تصاویر منتخب کریں۔");
 try{
  const urls=await uploadProductImages(files);
  const saved=await db.from("products").insert({name:name,price:price,original_price:originalPrice,discounted_price:discountedPrice>0?discountedPrice:null,stock:stock,category:category,description:description,fabric_details:document.getElementById("newFabricDetails").value.trim(),work_details:document.getElementById("newWorkDetails").value.trim(),includes_details:document.getElementById("newIncludesDetails").value.trim(),season_details:document.getElementById("newSeasonDetails").value.trim(),highlights:document.getElementById("newHighlights").value.trim(),image_url:urls[0],image_urls:urls,active:true});
  if(saved.error)return alert("پروڈکٹ محفوظ نہیں ہوئی: "+saved.error.message);
  ["newName","newPrice","newDiscountedPrice","newDescription","newImage","newFabricDetails","newWorkDetails","newIncludesDetails","newSeasonDetails","newHighlights"].forEach(function(x){document.getElementById(x).value=""});document.getElementById("newStock").value="1";
  await loadStore();await renderAdminProducts();alert("پروڈکٹ اور تصاویر کامیابی سے شامل ہوگئیں۔");
 }catch(e){alert(e.message||"تصاویر اپ لوڈ نہیں ہو سکیں۔")}
}
function productCode(p){return "LR-"+String(p.id||"").replace(/-/g,"").slice(0,8).toUpperCase()}
async function renderAdminProducts(){
  let r=await db.from("products").select("*").order("created_at",{ascending:false});if(r.error){document.getElementById("adminProducts").textContent="مصنوعات لوڈ نہیں ہو سکیں۔";return}
  document.getElementById("adminProducts").innerHTML=(r.data||[]).map(function(p){let im=getProductImages(p),code=productCode(p),search=esc((p.name+" "+code).toLowerCase());return '<div class="admin-item" data-product-search="'+search+'"><span><b style="font-size:13px">'+esc(p.name)+'</b><br><span style="display:inline-block;margin:5px 0;padding:4px 9px;border-radius:8px;background:#f5e4c9;color:#633e22;font-weight:800;letter-spacing:.5px">سوٹ نمبر: '+code+'</span><br>'+money(p.price)+' · اسٹاک: '+p.stock+'<br><small>'+im.length+' تصاویر</small></span><span><button class="smallbtn" onclick="editProduct(\''+p.id+'\')">ترمیم / تصویر</button> <button class="smallbtn danger" onclick="deleteProduct(\''+p.id+'\')">حذف</button></span></div>'}).join("")||'<p class="muted">ابھی کوئی پروڈکٹ نہیں۔</p>';
  filterAdminProducts();
}
function filterAdminProducts(){
  const q=(document.getElementById("adminProductSearch")?.value||"").trim().toLowerCase();
  document.querySelectorAll("#adminProducts .admin-item").forEach(function(el){el.style.display=(!q||el.dataset.productSearch.includes(q))?"flex":"none"});
}
let editingProductId=null;
async function editProduct(id){
  const r=await db.from("products").select("*").eq("id",id).single();if(r.error||!r.data)return alert("پروڈکٹ کی تفصیل نہیں کھل سکی۔");
  const p=r.data;editingProductId=id;
  document.getElementById("editProductName").value=p.name||"";
  document.getElementById("editProductPrice").value=p.original_price??p.price??0;
  document.getElementById("editProductDiscountedPrice").value=p.discounted_price??"";
  document.getElementById("editProductStock").value=p.stock??0;
  document.getElementById("editProductCategory").value=p.category||"لان";
  document.getElementById("editProductDescription").value=p.description||"";
  document.getElementById("editProductFabricDetails").value=p.fabric_details||p.fabric||"";
  document.getElementById("editProductWorkDetails").value=p.work_details||"";
  document.getElementById("editProductIncludesDetails").value=p.includes_details||"";
  document.getElementById("editProductSeasonDetails").value=p.season_details||"";
  document.getElementById("editProductHighlights").value=p.highlights||"";
  document.getElementById("editProductImages").value="";
  const imgs=getProductImages(p);
  document.getElementById("editCurrentImages").innerHTML='<b>سوٹ نمبر: '+productCode(p)+' — موجودہ تصاویر</b><div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">'+imgs.map(function(u){return '<img src="'+esc(u)+'" style="width:75px;height:85px;object-fit:cover;border-radius:9px;border:1px solid #eadfd2">'}).join("")+'</div><small>نئی تصویر منتخب نہ کرنے پر یہی تصاویر برقرار رہیں گی۔</small>';
  document.getElementById("productEditModal").classList.add("show");
}
async function saveProductEdit(){
  if(!editingProductId)return;
  const name=document.getElementById("editProductName").value.trim(),originalPrice=Number(document.getElementById("editProductPrice").value),discountedPrice=Number(document.getElementById("editProductDiscountedPrice").value||0),price=discountedPrice>0?discountedPrice:originalPrice,stock=Number(document.getElementById("editProductStock").value),files=Array.from(document.getElementById("editProductImages").files||[]);
  if(!name)return alert("پروڈکٹ کا نام درج کریں۔");
  if(originalPrice<=0||!Number.isFinite(originalPrice)||(discountedPrice>0&&(!Number.isFinite(discountedPrice)||discountedPrice>=originalPrice))||!Number.isInteger(stock)||stock<0)return alert("اصل قیمت، ڈسکاؤنٹ قیمت اور اسٹاک کی درست مقدار درج کریں۔ ڈسکاؤنٹ قیمت اصل قیمت سے کم ہونی چاہیے۔");
  if(files.length>3)return alert("زیادہ سے زیادہ 3 تصاویر منتخب کریں۔");
  try{
   let patch={name:name,price:price,original_price:originalPrice,discounted_price:discountedPrice>0?discountedPrice:null,stock:stock,category:document.getElementById("editProductCategory").value,description:document.getElementById("editProductDescription").value.trim(),fabric_details:document.getElementById("editProductFabricDetails").value.trim(),work_details:document.getElementById("editProductWorkDetails").value.trim(),includes_details:document.getElementById("editProductIncludesDetails").value.trim(),season_details:document.getElementById("editProductSeasonDetails").value.trim(),highlights:document.getElementById("editProductHighlights").value.trim(),updated_at:new Date().toISOString()};
   if(files.length){const urls=await uploadProductImages(files);patch.image_urls=urls;patch.image_url=urls[0]}
   const saved=await db.from("products").update(patch).eq("id",editingProductId);
   if(saved.error)return alert("تبدیلی محفوظ نہیں ہوئی: "+saved.error.message);
   closeModal("productEditModal");editingProductId=null;await loadStore();await renderAdminProducts();alert("سوٹ کی تمام تبدیلیاں کامیابی سے محفوظ ہوگئیں۔");
  }catch(e){alert(e.message||"تصویر اپ لوڈ نہیں ہو سکی۔")}
}
async function deleteProduct(id){if(!confirm("کیا یہ پروڈکٹ حذف کرنی ہے؟"))return;let r=await db.from("products").delete().eq("id",id);if(r.error)return alert("پروڈکٹ حذف نہیں ہوئی: "+r.error.message);delete cart[id];saveCart();await loadStore();await renderAdminProducts()}

function renderInternationalCountryEditors(){
 const el=document.getElementById("internationalCountryEditors");if(!el)return;
 const cfg=settings.international_shipping||{enabled:false,countries:[]},countries=Array.isArray(cfg.countries)?cfg.countries:[];
 el.innerHTML=countries.map(function(c,i){return '<div class="admin-item international-country-row" style="display:grid;grid-template-columns:1.2fr .65fr .8fr .8fr auto auto;gap:7px;align-items:center;margin:8px 0"><input data-intl-country value="'+esc(c.country||"")+'" placeholder="ملک، مثلاً Saudi Arabia"><input data-intl-currency value="'+esc(c.currency||"")+'" maxlength="5" placeholder="کرنسی، مثلاً SAR"><input data-intl-rate type="number" min="0" step="0.0001" value="'+(Number(c.rate_pkr)||"")+'" placeholder="1 "+esc(c.currency||"USD")+" = کتنے PKR؟"><input data-intl-fee type="number" min="0" step="0.01" value="'+(Number(c.shipping_fee)||"")+'" placeholder="ڈیلیوری فیس (PKR)"><label class="checkline"><input data-intl-active type="checkbox" '+(c.active===true?"checked":"")+'> فعال</label><button type="button" class="smallbtn danger" onclick="this.closest(\'.international-country-row\').remove()">حذف</button></div>';}).join("")||'<p class="muted">ابھی کوئی ملک شامل نہیں۔ نیا ملک شامل کریں۔</p>';
 const toggle=document.getElementById("internationalEnabled");if(toggle)toggle.checked=cfg.enabled===true;
 const hint=document.getElementById("internationalSettingsHint");if(hint)hint.textContent=cfg.enabled?"انٹرنیشنل سیٹنگ آن ہے؛ صرف وہ ممالک دستیاب تصور ہوں گے جن پر فعال کا نشان ہے۔":"انٹرنیشنل سیل بند ہے۔ پاکستان کی موجودہ سیٹنگز متاثر نہیں ہوں گی۔";
}
function addInternationalCountryEditor(){
 const el=document.getElementById("internationalCountryEditors");if(!el)return;
 if(!Array.isArray(settings.international_shipping?.countries))settings.international_shipping={enabled:false,base_currency:"PKR",countries:[]};
 settings.international_shipping.countries.push({country:"",currency:"",rate_pkr:0,shipping_fee:0,active:false});
 renderInternationalCountryEditors();
 const rows=el.querySelectorAll(".international-country-row"),last=rows[rows.length-1];if(last){last.scrollIntoView({behavior:"smooth",block:"nearest"});last.querySelector("[data-intl-country]")?.focus();}
}
function readInternationalCountryEditors(){
 return Array.from(document.querySelectorAll("#internationalCountryEditors .international-country-row")).map(function(row){return {country:row.querySelector("[data-intl-country]").value.trim(),currency:row.querySelector("[data-intl-currency]").value.trim().toUpperCase(),rate_pkr:Number(row.querySelector("[data-intl-rate]").value)||0,shipping_fee:Number(row.querySelector("[data-intl-fee]").value)||0,active:row.querySelector("[data-intl-active]").checked};}).filter(function(c){return c.country||c.currency||c.rate_pkr||c.shipping_fee;});
}
function renderPaymentAccountEditors(){
 const el=document.getElementById("paymentAccountEditors");if(!el)return;
 el.innerHTML=settings.payment_accounts.map(function(a,i){return '<div class="admin-item" style="display:block"><b>اکاؤنٹ '+(i+1)+'</b><div class="field"><label>سروس / بینک</label><input data-pay="service" value="'+esc(a.service||"")+'" placeholder="ایزی پیسہ / جاز کیش / بینک"></div><div class="field"><label>اکاؤنٹ ہولڈر کا نام</label><input data-pay="holder" value="'+esc(a.holder||"")+'"></div><div class="field"><label>اکاؤنٹ نمبر</label><input data-pay="number" value="'+esc(a.number||"")+'"></div><div class="field"><label>IBAN نمبر (اختیاری)</label><input data-pay="iban" value="'+esc(a.iban||"")+'" placeholder="PK00ABCD0000000000000000"></div><div class="field"><label>ادائیگی کی ہدایات</label><textarea data-pay="instructions">'+esc(a.instructions||"")+'</textarea></div><button class="smallbtn danger" onclick="removePaymentAccountEditor('+i+')">اکاؤنٹ ہٹائیں</button></div>'}).join("")||'<p class="muted">ابھی کوئی اکاؤنٹ شامل نہیں۔</p>';
}
function addPaymentAccountEditor(){try{if(!Array.isArray(settings.payment_accounts))settings.payment_accounts=[];settings.payment_accounts.push({service:"",holder:"",number:"",iban:"",instructions:""});renderPaymentAccountEditors();const editors=document.getElementById("paymentAccountEditors");if(editors){editors.scrollIntoView({behavior:"smooth",block:"nearest"});const first=editors.querySelector(".admin-item:last-child [data-pay=service]");if(first)first.focus();}}catch(e){console.error("Add payment account error:",e);alert("اکاؤنٹ کا فارم نہیں کھل سکا۔ براہ کرم سیٹنگز دوبارہ کھولیں۔")}}
function removePaymentAccountEditor(i){settings.payment_accounts.splice(i,1);renderPaymentAccountEditors()}
function readPaymentAccountEditors(){return Array.from(document.querySelectorAll("#paymentAccountEditors .admin-item")).map(function(c){function g(k){return c.querySelector('[data-pay="'+k+'"]').value.trim()}return {service:g("service"),holder:g("holder"),number:g("number"),iban:g("iban"),instructions:g("instructions")}}).filter(function(a){return a.service&&a.holder&&a.number})}
function paymentServiceType(service){const x=String(service||"").toLowerCase().replaceAll(" ","").replaceAll("-","").replaceAll("_","");if(/easypaisa|ایزیپیسہ/.test(x))return "easypaisa";if(/jazzcash|جازکیش/.test(x))return "jazzcash";if(/bank|بینک|hbl|ubl|mcb|meezan|alfalah|faysal|askari|nbp/.test(x))return "bank";return "other";}
function chooseCheckoutPayment(method,index){const payment=document.getElementById("payment"),sel=document.getElementById("paymentAccount");if(!payment||!sel)return;payment.value=method;if(method==="online"&&index!==undefined)sel.value=String(index);togglePaymentDetails();}
function renderCustomerPaymentOptions(){const box=document.getElementById("customerPaymentAccounts"),sel=document.getElementById("paymentAccount"),cards=document.getElementById("paymentMethodCards");if(!box||!sel)return;const previous=sel.value,accounts=Array.isArray(settings.payment_accounts)?settings.payment_accounts:[];box.innerHTML="";sel.innerHTML=accounts.map(function(a,i){return '<option value="'+i+'">'+esc(a.service)+' — '+esc(a.holder)+'</option>'}).join("");sel.disabled=!accounts.length;if(accounts.some(function(x,i){return String(i)===previous;}))sel.value=previous;const offer=getFreeDeliveryOffer(),selectedPayment=document.getElementById("payment")?.value||"cod",selectedIndex=Number(sel.value||0),isPakistanDelivery=!selectedShippingCountry();if(cards){let html='<label style="display:flex;align-items:center;gap:14px;padding:18px 16px;border-bottom:1px solid #ddd;cursor:pointer;background:'+(selectedPayment==="cod"?"#f4f6ff":"#fff")+'"><input type="radio" name="checkoutPaymentChoice" '+(selectedPayment==="cod"?"checked":"")+' onchange="chooseCheckoutPayment(\'cod\')" style="width:20px;height:20px;accent-color:#1263c7;flex:none"><span style="font-size:17px;font-weight:750">کیش آن ڈیلیوری (Cash on Delivery)</span><span style="margin-left:auto;white-space:nowrap;font-size:12px;color:#765238">معمول کے مطابق ڈیلیوری فیس</span></label>';accounts.forEach(function(acc,i){const type=paymentServiceType(acc.service),qualifies=isPakistanDelivery&&offer.enabled&&offer.methods.includes(type),isSelected=selectedPayment==="online"&&selectedIndex===i;const title=type==="bank"?"Bank Deposit":type==="easypaisa"?"Easypaisa":type==="jazzcash"?"JazzCash":esc(acc.service);html+='<label style="display:flex;align-items:center;gap:14px;padding:18px 16px;border-bottom:1px solid #ddd;cursor:pointer;background:'+(isSelected?"#f4f6ff":"#fff")+'"><input type="radio" name="checkoutPaymentChoice" '+(isSelected?"checked":"")+' onchange="chooseCheckoutPayment(\'online\','+i+')" style="width:20px;height:20px;accent-color:#1263c7;flex:none"><span style="font-size:17px;font-weight:750">'+title+(qualifies?' — <span style=&quot;color:#16804a&quot;>Get Free Delivery 🚚</span>':'')+'</span></label>';if(isSelected){html+='<div style="padding:18px 16px;background:#f6f6f6;border-bottom:1px solid #ddd;font-size:16px;line-height:1.7">'+(type==="bank"?'<div><b>Bank Name:</b> '+esc(acc.service)+'</div>':"")+'<div><b>Account Name:</b> '+esc(acc.holder)+'</div><div><b>Account Number:</b> '+esc(acc.number)+'</div>'+(acc.iban?'<div><b>IBAN:</b> '+esc(acc.iban)+'</div>':"")+'<div style="margin-top:12px">'+esc(acc.instructions||"اس اکاؤنٹ میں رقم منتقل کریں، پھر ٹرانزیکشن ریفرنس درج کریں۔")+'</div></div>';}});cards.innerHTML=html;}const panel=document.getElementById("onlinePaymentPanel");if(panel)panel.classList.toggle("hidden",selectedPayment!=="online");}
function togglePaymentDetails(){const method=document.getElementById("payment");const panel=document.getElementById("onlinePaymentPanel");if(!method||!panel)return;const on=method.value==="online";panel.classList.toggle("hidden",!on);if(on){renderCustomerPaymentOptions();const accounts=settings.payment_accounts||[];if(!accounts.length)alert("آن لائن ادائیگی کے اکاؤنٹس ابھی شامل نہیں۔ فی الحال کیش آن ڈیلیوری منتخب کریں۔");}renderCart();}

async function loadHomeScreenVideoStatus(){
 const el=document.getElementById("homeScreenVideoStatus");if(!el)return;
 try{
  const r=await db.from("store_settings").select("home_video_url").eq("id",1).maybeSingle();
  if(r.error)throw r.error;
  el.textContent=r.data&&r.data.home_video_url?"ہوم اسکرین پر ویڈیو فعال ہے۔ نئی ویڈیو اپ لوڈ کرنے پر یہی فائل تبدیل ہوگی۔":"ابھی ہوم اسکرین کی نئی ویڈیو منتخب نہیں کی گئی۔";
 }catch(e){el.textContent="ویڈیو کی حالت لوڈ نہیں ہو سکی: "+(e.message||"");}
}
async function uploadHomeScreenVideo(){
 const input=document.getElementById("homeScreenVideoFile"),btn=document.getElementById("uploadHomeScreenVideoBtn"),status=document.getElementById("homeScreenVideoUploadStatus");
 const say=function(s,ok){if(status){status.textContent=s;status.style.color=ok?"#26734d":"#a33";}};
 if(!currentAdminUser)return say("پہلے مجاز ایڈمن اکاؤنٹ سے لاگ اِن کریں۔",false);
 const file=input&&input.files&&input.files[0];if(!file)return say("پہلے MP4 ویڈیو منتخب کریں۔",false);
 if(file.type!=="video/mp4"&&!/\.mp4$/i.test(file.name))return say("صرف MP4 ویڈیو اپ لوڈ کی جا سکتی ہے۔",false);
 if(file.size>100*1024*1024)return say("ویڈیو 100 MB سے بڑی ہے۔ اسے compress کرکے دوبارہ منتخب کریں۔",false);
 if(!db||!db.storage)return say("اسٹوریج سے رابطہ نہیں ہو سکا۔",false);
 if(!confirm("نئی ویڈیو اپ لوڈ کرنے سے موجودہ ہوم اسکرین ویڈیو خود تبدیل ہو جائے گی۔ کیا جاری رکھیں؟"))return;
 btn.disabled=true;btn.textContent="ویڈیو اپ لوڈ ہو رہی ہے…";say("ویڈیو اپ لوڈ ہو رہی ہے، براہِ کرم انتظار کریں…",true);
 try{
  const path="home-screen/current.mp4";
  const uploaded=await db.storage.from("home-screen-media").upload(path,file,{contentType:"video/mp4",upsert:true,cacheControl:"60"});
  if(uploaded.error)throw uploaded.error;
  const publicUrl=db.storage.from("home-screen-media").getPublicUrl(path).data.publicUrl;
  const saved=await db.from("store_settings").update({home_video_url:publicUrl,updated_at:new Date().toISOString()}).eq("id",1).select("id,home_video_url").maybeSingle();
  if(saved.error)throw saved.error;if(!saved.data)throw new Error("ڈیٹابیس نے ویڈیو لنک محفوظ نہیں کیا۔");
  say("نئی ویڈیو کامیابی سے فعال ہوگئی۔ پرانی ویڈیو اسی فائل کے ساتھ تبدیل ہو گئی ہے۔",true);
  input.value="";await loadHomeScreenVideoStatus();
 }catch(e){console.error("Home screen video upload:",e);say("ویڈیو محفوظ نہیں ہوئی: "+(e.message||"دوبارہ کوشش کریں"),false);}
 finally{btn.disabled=false;btn.textContent="نئی ویڈیو اپ لوڈ کریں اور پرانی تبدیل کریں";}
}
async function saveSettings(){
 const status=document.getElementById("settingsSaveStatus");
 const say=function(message,ok){if(status){status.textContent=message;status.style.color=ok?"#26734d":"#a33";}else alert(message);};
 try{
  if(!db)return say("سرور سے رابطہ نہیں ہے۔ صفحہ دوبارہ کھولیں۔",false);
  const auth=await db.auth.getUser();
  if(auth.error||!auth.data.user)return say("سیٹنگز محفوظ کرنے کے لیے پہلے ایڈمن لاگ اِن کریں۔",false);
  const nums=["waNumber1","waNumber2","waNumber3"].map(function(id){const el=document.getElementById(id);return el?el.value.replace(/\\D/g,""):""});const visibility=[1,2,3].map(function(n){const cb=document.getElementById("waVisible"+n);return cb?cb.checked:true;});const savedNums=nums;
  const orderWhatsAppIndex=Number(document.getElementById("orderWhatsAppIndex")?.value||0);if(!savedNums[orderWhatsAppIndex])return say("آرڈر وصول کرنے کے لیے منتخب واٹس ایپ نمبر پہلے درج کریں۔",false);
   const deliveryAreas=Array.from(document.querySelectorAll("#deliveryAreaEditors .delivery-area-row")).map(function(row){return {name:row.querySelector("[data-area-name]").value.trim(),fee:Math.max(0,Number(row.querySelector("[data-area-fee]").value)||0),active:row.querySelector("[data-area-active]").checked};}).filter(function(x){return x.name;});if(!deliveryAreas.length)return say("کم از کم ایک شہر یا علاقہ شامل کریں۔",false);if(new Set(deliveryAreas.map(function(x){return x.name.toLocaleLowerCase();})).size!==deliveryAreas.length)return say("ہر شہر کا نام منفرد درج کریں۔",false);const fee=Number(deliveryAreas[0].fee||0);
  const topNotice=document.getElementById("topNoticeInput")?.value.trim()||"";const showContact=!!document.getElementById("showContact")?.checked;
  const intlCountries=readInternationalCountryEditors();const intlEnabled=!!document.getElementById("internationalEnabled")?.checked;if(intlEnabled&&!intlCountries.some(function(c){return c.active&&c.country&&/^[A-Z]{3}$/.test(c.currency)&&c.rate_pkr>0;}))return say("انٹرنیشنل سیل فعال کرنے کے لیے کم از کم ایک ملک، تین حرفی کرنسی کوڈ اور درست ایکسچینج ریٹ درج کرکے فعال کریں۔",false);if(intlCountries.some(function(c){return c.active&&(!c.country||!/^[A-Z]{3}$/.test(c.currency)||c.rate_pkr<=0||c.shipping_fee<0);}))return say("ہر فعال ملک کے لیے نام، تین حرفی کرنسی کوڈ، مثبت ایکسچینج ریٹ اور درست ڈیلیوری فیس درج کریں۔",false);if(new Set(intlCountries.map(function(c){return c.country.toLocaleLowerCase();})).size!==intlCountries.length)return say("انٹرنیشنل فہرست میں ہر ملک کا نام منفرد ہونا چاہیے۔",false);const freeDeliveryOffer={enabled:!!document.getElementById("freeDeliveryEnabled")?.checked,message:document.getElementById("freeDeliveryMessage")?.value.trim()||"بینک ٹرانسفر، جاز کیش اور ایزی پیسہ پر فری ڈیلیوری",methods:["bank","jazzcash","easypaisa"].filter(function(m){return !!document.getElementById("freeDeliveryMethod_"+m)?.checked;})};const discountValue=Math.max(0,Number(document.getElementById("discountCodeValue")?.value)||0),discountCode=String(document.getElementById("discountCodeText")?.value||"").trim().toUpperCase();if(discountCode&&!/^[A-Z0-9_-]{3,40}$/.test(discountCode))return say("ڈسکاؤنٹ کوڈ میں صرف انگریزی حروف، نمبر، ڈیش یا انڈر اسکور استعمال کریں (3 سے 40 حروف)۔",false);if(document.getElementById("discountCodeEnabled")?.checked&&(!discountCode||discountValue<=0||(document.getElementById("discountCodeType")?.value==="percent"&&discountValue>100)))return say("فعال ڈسکاؤنٹ کے لیے درست کوڈ اور رعایت کی مقدار درج کریں۔",false);const discountConfig={enabled:!!document.getElementById("discountCodeEnabled")?.checked,code:discountCode,type:document.getElementById("discountCodeType")?.value==="fixed"?"fixed":"percent",value:discountValue};const internationalShipping={...(settings.international_shipping||{}),enabled:intlEnabled,base_currency:"PKR",countries:intlCountries,free_delivery_offer:freeDeliveryOffer,discount_code:discountConfig};
  const socialLinks=readSocialLinkEditors();if(socialLinks.length>10)return say("زیادہ سے زیادہ 10 سوشل میڈیا لنکس شامل کریں۔",false);for(const x of socialLinks){let u;try{u=new URL(x.url)}catch(e){return say("ہر سوشل میڈیا لنک مکمل اور درست URL ہونا چاہیے۔",false)}if(u.protocol!=="https:")return say("سوشل میڈیا لنکس https:// سے شروع ہونے چاہئیں۔",false);}
  const cards=Array.from(document.querySelectorAll("#paymentAccountEditors .admin-item"));
  const accounts=[];
  for(let i=0;i<cards.length;i++){
   const c=cards[i],get=function(k){return c.querySelector('[data-pay="'+k+'"]')?.value.trim()||""};
   const a={service:get("service"),holder:get("holder"),number:get("number"),instructions:get("instructions")};
   if(!a.service||!a.holder||!a.number)return say("اکاؤنٹ "+(i+1)+" نامکمل ہے۔ سروس/بینک، اکاؤنٹ ہولڈر اور اکاؤنٹ نمبر تینوں درج کریں۔",false);
   accounts.push(a);
  }
  say("سیٹنگز محفوظ ہو رہی ہیں…",true);
  const r=await db.from("store_settings").update({whatsapp_number:savedNums[0]||savedNums.find(Boolean)||"",whatsapp_numbers:savedNums,whatsapp_visibility:visibility,order_whatsapp_index:orderWhatsAppIndex,delivery_fee:fee,delivery_areas:deliveryAreas,payment_accounts:accounts,top_notice:topNotice,show_contact:showContact,international_shipping:internationalShipping,social_links:socialLinks,updated_at:new Date().toISOString()}).eq("id",1).select("id,payment_accounts,delivery_fee,whatsapp_numbers,whatsapp_visibility,top_notice,show_contact,international_shipping,social_links").maybeSingle();
  if(r.error)return say("محفوظ نہیں ہوا: "+r.error.message,false);
  if(!r.data)return say("ڈیٹابیس نے تبدیلی قبول نہیں کی۔ ایڈمن اکاؤنٹ کی اجازت چیک کریں اور دوبارہ لاگ اِن کریں۔",false);
  settings={wa:savedNums[0]||savedNums.find(Boolean)||"",was:savedNums,whatsapp_visibility:visibility,order_whatsapp_index:Number(document.getElementById("orderWhatsAppIndex")?.value||0),fee:fee,delivery_areas:deliveryAreas,payment_accounts:Array.isArray(r.data.payment_accounts)?r.data.payment_accounts:[],top_notice:r.data.top_notice||topNotice,show_contact:r.data.show_contact!==false,international_shipping:r.data.international_shipping||internationalShipping,social_links:Array.isArray(r.data.social_links)?r.data.social_links:socialLinks};renderTopNotice();renderFooterContact();renderSocialLinks();
  renderCustomerDeliveryAreas();renderCart();renderDeliveryAreaEditors();renderPaymentAccountEditors();renderCustomerPaymentOptions();renderInternationalCountryEditors();
  say("محفوظ ہوگیا! انٹرنیشنل ممالک کی سیٹنگز بھی ڈیٹابیس میں محفوظ ہیں۔",true);
 }catch(e){console.error("saveSettings failed:",e);say("محفوظ کرتے وقت خرابی: "+(e&&e.message?e.message:"نامعلوم مسئلہ"),false);}
}
let smsCustomers=[],smsSelected=new Set(),smsQueue=[],smsQueueIndex=0;
async function enableCustomerPush(){
 const status=document.getElementById("customerPushStatus");
 const say=(s)=>{if(status)status.textContent=s;};
 if(!("Notification" in window)||!("serviceWorker" in navigator)||!("PushManager" in window))return say("اس براؤزر میں ویب نوٹیفکیشن دستیاب نہیں۔ Chrome میں ویب سائٹ کھولیں۔");
 if(!window.isSecureContext)return say("ویب سائٹ HTTPS پر کھولیں۔");
 try{
  let permission=Notification.permission;
  if(permission==="default")permission=await Notification.requestPermission();
  if(permission!=="granted")return say("نوٹیفکیشن کی اجازت نہیں ملی۔ Chrome Site Settings میں Notifications کو Allow کریں۔");
  const reg=await navigator.serviceWorker.register("./sw.js",{scope:"./"});
  await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array("BDWcucU-eKNPgdPGPnaXq4W0eG1mrYw37EXjDq7BjANmNXhQtcLM3BAsb5iGNoMd0-Nk4ggEaCMvkjHgCUTfTbA")});
  const keys=sub.toJSON().keys||{};
  const saved=await db.from("customer_push_subscriptions").insert({endpoint:sub.endpoint,p256dh:keys.p256dh,auth:keys.auth});
  if(saved.error && saved.error.code!=="23505")throw saved.error;
  say("شکریہ! اس موبائل پر لباسِ راحت کی نئی کلیکشن کی اطلاع آن ہوگئی ہے۔");
 }catch(e){console.error("Customer push setup",e);say("نوٹیفکیشن فعال نہیں ہوا: "+(e.message||"دوبارہ کوشش کریں"));}
}
async function sendCustomerCollectionPush(){
 if(!currentAdminUser)return alert("پہلے ایڈمن لاگ اِن کریں۔");
 const body=(document.getElementById("collectionSmsText")?.value||"لباسِ راحت میں نئی کلیکشن آ گئی ہے۔ ویب سائٹ وزٹ کریں۔").trim();
 const status=document.getElementById("customerPushAdminStatus");if(status)status.textContent="نوٹیفکیشن بھیجے جا رہے ہیں…";
 try{
  const session=await db.auth.getSession();const token=session.data?.session?.access_token;
  if(!token)throw new Error("ایڈمن سیشن دوبارہ لاگ اِن کریں۔");
  const res=await fetch(SB_URL+"/functions/v1/lr-send-customer-push",{method:"POST",headers:{"Content-Type":"application/json","apikey":SB_KEY,"Authorization":"Bearer "+token},body:JSON.stringify({title:"لباسِ راحت — نئی کلیکشن",body})});
  const data=await res.json().catch(()=>({}));
  if(!res.ok)throw new Error(data.message||data.error||("سرور خرابی "+res.status));
  if(status)status.textContent="اطلاع بھیج دی گئی: "+data.sent+" موبائلز تک پہنچی۔ غیر فعال سبسکرپشنز: "+data.expired+"، ناکام: "+data.failed+".";
  alert("Push اطلاع مکمل۔ کامیاب: "+data.sent+"، ناکام: "+data.failed);
 }catch(e){if(status)status.textContent="اطلاع نہیں بھیجی جا سکی: "+e.message;alert("Push اطلاع کی خرابی: "+e.message);}
}
function openNextCustomerWhatsApp(){
 const message=(document.getElementById("collectionSmsText")?.value||"").trim();
 if(!message)return alert("پیغام لکھیں۔");
 const list=smsCustomers.filter(x=>smsSelected.has(x.phone));
 if(!list.length)return alert("کم از کم ایک گاہک منتخب کریں۔");
 const c=list[0],phone=c.phone.replace(/[^0-9]/g,"").replace(/^0/,"92");
 window.open("https://wa.me/"+phone+"?text="+encodeURIComponent(message),"_blank");
 const status=document.getElementById("whatsAppSendStatus");
 if(status)status.textContent="WhatsApp میں "+c.name+" کا پیغام کھولا گیا ہے۔ وہاں Send دبائیں، پھر اگلے گاہک کے لیے دوبارہ بٹن دبائیں۔";
}

async function loadSmsCustomers(){
 const el=document.getElementById("smsCustomerList");if(el)el.textContent="گاہکوں کی فہرست لوڈ ہو رہی ہے…";
 const r=await db.from("store_orders").select("customer_name,phone,status,created_at").eq("status","delivered").order("created_at",{ascending:false}).limit(1000);
 if(r.error){if(el)el.textContent="گاہکوں کی فہرست لوڈ نہیں ہوئی: "+r.error.message;return}
 const seen=new Set();smsCustomers=[];
 (r.data||[]).forEach(function(o){const phone=String(o.phone||"").replace(/[^0-9+]/g,"");if(phone.length>=10&&!seen.has(phone)){seen.add(phone);smsCustomers.push({name:o.customer_name||"گاہک",phone:phone})}});
 smsSelected=new Set(smsCustomers.map(x=>x.phone));renderSmsCustomers();
}
function renderSmsCustomers(){
 const el=document.getElementById("smsCustomerList");if(!el)return;
 el.innerHTML=smsCustomers.map(function(c){return '<label class="admin-item" style="display:flex;align-items:center;gap:10px"><input type="checkbox" '+(smsSelected.has(c.phone)?'checked':'')+' onchange="toggleSmsCustomer(\''+esc(c.phone)+'\',this.checked)"><span><b>'+esc(c.name)+'</b><br><small>'+esc(c.phone)+'</small></span></label>'}).join("")||'<p class="muted">ابھی کسی ڈیلیور شدہ آرڈر کا فون نمبر موجود نہیں۔</p>';
 const count=document.getElementById("smsCustomerCount");if(count)count.textContent="کل منفرد گاہک: "+smsCustomers.length+" · منتخب: "+smsSelected.size;
}
function toggleSmsCustomer(phone,checked){if(checked)smsSelected.add(phone);else smsSelected.delete(phone);renderSmsCustomers()}
function toggleAllSmsCustomers(checked){smsSelected=new Set(checked?smsCustomers.map(x=>x.phone):[]);renderSmsCustomers()}
function openNextCustomerSms(){
 const message=(document.getElementById("collectionSmsText")?.value||"").trim();
 if(!message)return alert("SMS پیغام لکھیں۔");
 smsQueue=smsCustomers.filter(c=>smsSelected.has(c.phone));smsQueueIndex=0;
 if(!smsQueue.length)return alert("کم از کم ایک گاہک منتخب کریں۔");
 const c=smsQueue[smsQueueIndex],url="sms:"+encodeURIComponent(c.phone)+"?body="+encodeURIComponent(message);
 document.getElementById("smsSendStatus").textContent="SMS "+c.name+" ("+c.phone+") کے لیے کھولا جا رہا ہے۔ بھیجنے کے بعد واپس آ کر اگلا SMS کھولیں۔";
 window.location.href=url;
 if(smsQueue.length>1)setTimeout(function(){if(confirm("اگلے منتخب گاہک کے لیے SMS کھولیں؟")){smsQueueIndex++;if(smsQueueIndex<smsQueue.length){const n=smsQueue[smsQueueIndex];window.location.href="sms:"+encodeURIComponent(n.phone)+"?body="+encodeURIComponent(message);document.getElementById("smsSendStatus").textContent="اگلا نمبر: "+n.name+" ("+(smsQueueIndex+1)+"/"+smsQueue.length+")";}else document.getElementById("smsSendStatus").textContent="تمام منتخب نمبروں کے SMS کھول دیے گئے۔ ہر پیغام Messages ایپ میں Send کرنا ضروری ہے۔";}},1200);
}
let adminOrderCountryFilter="Pakistan";
function filterAdminOrdersByCountry(filter,button){
 adminOrderCountryFilter=filter==="international"?"international":"Pakistan";
 document.querySelectorAll("#ordersTab .order-country-tabs .filter").forEach(function(x){x.classList.toggle("active",x===button)});
 renderAdminOrdersList();
}
function renderAdminOrdersList(){
 const el=document.getElementById("adminOrders");if(!el)return;
 const selected=storeOrders.filter(function(o){const country=String(o.shipping_country||"Pakistan").trim().toLowerCase();const intl=country!=="pakistan"&&country!=="pk";return adminOrderCountryFilter==="international"?intl:!intl;});
 const labels={pending:"نیا آرڈر",confirmed:"کنفرم — ڈیلیور نہیں ہوا",packed:"پیک ہوگیا — ڈیلیور نہیں ہوا",shipped:"بھیج دیا گیا — ڈیلیور نہیں ہوا",delivered:"ڈیلیور ہوگیا",cancelled:"منسوخ",returned:"واپس",refunded:"رقم واپس"};
 el.innerHTML=selected.map(function(o){
 const cls=o.status==="pending"?"order-new":["confirmed","packed","shipped"].includes(o.status)?"order-progress":o.status==="delivered"?"order-delivered":"";
 const badge=o.status==="pending"?'<span class="order-state new">● نیا آرڈر</span>':["confirmed","packed","shipped"].includes(o.status)?'<span class="order-state progress">● زیرِ تکمیل</span>':o.status==="delivered"?'<span class="order-state done">✓ ڈیلیور شدہ</span>':'<span class="order-state">'+esc(labels[o.status]||o.status)+'</span>';
 return '<div class="admin-item '+cls+'"><span><b>'+esc(o.order_no)+' · '+esc(o.customer_name)+'</b><br>'+esc(o.phone)+' · '+money(o.total)+'<br><small>🌍 '+esc(o.shipping_country||"Pakistan")+'</small><br>'+badge+'<br><small>'+esc(labels[o.status]||o.status)+' · ادائیگی: '+(o.payment_method==="online"?"آن لائن":"کیش آن ڈیلیوری")+' · '+esc(o.payment_status||"unpaid")+(o.payment_receipt_path?" · رسید موجود":" · رسید نہیں")+'</small></span><span><button class="smallbtn" onclick="showOrder(\''+o.id+'\')">تفصیل / اسٹیٹس</button> <button class="smallbtn" onclick="sendThankYouSMS(\''+o.id+'\')">شکریہ SMS</button></span></div>';
 }).join("")||'<p class="muted">'+(adminOrderCountryFilter==="international"?"ابھی کوئی انٹرنیشنل آرڈر موجود نہیں۔":"ابھی کوئی پاکستان کا آرڈر موجود نہیں۔")+'</p>';
}
async function renderAdminOrders(){
 let r=await db.from("store_orders").select("*").order("created_at",{ascending:false}).limit(100);
 const el=document.getElementById("adminOrders");if(r.error){if(el)el.textContent="آرڈرز لوڈ نہیں ہو سکے: "+r.error.message;return}
 storeOrders=r.data||[];
 const fresh=storeOrders.filter(o=>o.status==="pending").length;
 const progress=storeOrders.filter(o=>["confirmed","packed","shipped"].includes(o.status)).length;
 const done=storeOrders.filter(o=>o.status==="delivered").length;
 const local=storeOrders.filter(function(o){const c=String(o.shipping_country||"Pakistan").trim().toLowerCase();return c==="pakistan"||c==="pk";}).length;
 const international=storeOrders.length-local;
 [["newOrderCount",fresh],["progressOrderCount",progress],["deliveredOrderCount",done],["newOrderTabCount",fresh],["localOrderCount",local],["internationalOrderCount",international]].forEach(function(x){const n=document.getElementById(x[0]);if(n)n.textContent=x[1]});
 const active=document.querySelector('#ordersTab .order-country-tabs [data-order-country="'+adminOrderCountryFilter+'"]');
 document.querySelectorAll("#ordersTab .order-country-tabs .filter").forEach(function(x){x.classList.toggle("active",x===active)});
 renderAdminOrdersList();
}
function sendThankYouSMS(id){
 const o=storeOrders.find(function(x){return x.id===id});if(!o)return;
 const phone=String(o.phone||"").replace(/[^0-9+]/g,"");if(!phone)return alert("اس آرڈر میں موبائل نمبر موجود نہیں۔");
  const isEnglish=o.customer_language==="en";
  const message=(isEnglish?[
   "Assalamu Alaikum "+(o.customer_name||"Dear Customer")+"!",
   "",
   "Thank you for shopping with LIBAAS E RAAHAT. Your order "+(o.order_no||"")+" has been received successfully.",
   "",
   "We will do our best to deliver your order to your doorstep as soon as possible.",
   "",
   "May Allah bless you with health, happiness and prosperity. Your trust means a great deal to us.",
   "",
   "🌸 We would also appreciate your valuable feedback.",
   "",
   "LIBAAS E RAAHAT — Thank you for your trust!"
  ]:[
   "السلام علیکم "+(o.customer_name||"محترم گاہک")+" صاحب/صاحبہ!",
   "",
   "لباسِ راحت (LIBAAS E RAAHAT) سے خریداری کرنے کا بہت شکریہ۔ آپ کا آرڈر نمبر "+(o.order_no||"")+" کامیابی سے موصول ہو گیا ہے۔",
   "",
   "ان شاء اللہ آپ کا آرڈر جلد از جلد آپ کی دہلیز تک پہنچایا جائے گا۔",
   "",
   "اللہ تعالیٰ آپ کے رزق، صحت اور خوشیوں میں برکت عطا فرمائے۔ آپ کے اعتماد کا تہِ دل سے شکریہ۔",
   "",
   "🌸 ایک چھوٹی سی گزارش: براہِ کرم اپنا قیمتی فیڈبیک ضرور شیئر کریں۔ آپ کی رائے ہمارے لیے بہت اہم ہے۔",
   "",
   "لباسِ راحت — آپ کے اعتماد کا شکریہ!"
  ]).join("\n");
 window.location.href="sms:"+phone+"?body="+encodeURIComponent(message);
}
function chooseOrderStatus(o,details){
 return new Promise(function(resolve){
  const labels={pending:"نیا آرڈر",confirmed:"آرڈر کنفرم",packed:"پارسل پیک ہوگیا",shipped:"پارسل بھیج دیا گیا",delivered:"کسٹمر کو ڈیلیور ہوگیا",cancelled:"آرڈر منسوخ کریں",returned:"آرڈر واپس ہوگیا",refunded:"رقم واپس کردی گئی"};
  const overlay=document.createElement("div");
  overlay.style.cssText="position:fixed;inset:0;z-index:99999;background:#160e0bd9;display:flex;align-items:center;justify-content:center;padding:16px";
  const panel=document.createElement("div");
  panel.dir="rtl";panel.style.cssText="width:min(100%,430px);background:#fffdf9;color:#3b241d;border-radius:18px;padding:20px;box-shadow:0 18px 60px #0008;font-family:inherit";
  panel.innerHTML='<h3 style="margin:0 0 10px;font-size:20px">آرڈر اسٹیٹس منتخب کریں</h3><p style="margin:0 0 12px;line-height:1.7;font-size:14px">آرڈر: '+esc(o.order_no||"")+' · '+esc(o.customer_name||"")+'</p><div style="max-height:240px;overflow:auto;white-space:pre-line;font-size:13px;color:#806e62;margin-bottom:14px">'+esc(details)+'</div><label for="orderStatusChoice" style="display:block;margin-bottom:7px;font-weight:700">نئی حالت منتخب کریں</label><select id="orderStatusChoice" style="width:100%;padding:13px;border:1px solid #cbb9a8;border-radius:10px;background:#fff;font-size:16px;color:#3b241d">'+Object.keys(labels).map(function(k){return '<option value="'+k+'" '+(o.status===k?'selected':'')+'>'+labels[k]+'</option>';}).join("")+'</select><div style="display:flex;gap:10px;margin-top:18px"><button type="button" data-action="cancel" style="flex:1;padding:12px;border:1px solid #cbb9a8;border-radius:10px;background:#fff;color:#3b241d;font-weight:700">واپس</button><button type="button" data-action="ok" style="flex:1;padding:12px;border:0;border-radius:10px;background:#684638;color:#fff;font-weight:700">اوکے، محفوظ کریں</button></div>';
  overlay.appendChild(panel);document.body.appendChild(overlay);
  panel.querySelector('[data-action="cancel"]').onclick=function(){overlay.remove();resolve(null);};
  panel.querySelector('[data-action="ok"]').onclick=function(){const value=panel.querySelector("#orderStatusChoice").value;overlay.remove();resolve(value);};
 });
}
async function showOrder(id){
 let o=storeOrders.find(function(x){return x.id===id});if(!o)return;
 let details="کسٹمر: "+(o.customer_name||"درج نہیں")+"\nموبائل نمبر: "+(o.phone||"درج نہیں")+"\nملک: "+(o.shipping_country||"Pakistan")+"\nشہر / علاقہ: "+(o.area||"درج نہیں")+"\nمکمل پتہ: "+(o.address||"درج نہیں")+"\n\nآرڈر کی اشیاء:\n"+(o.items||[]).map(function(x){return x.name+" × "+x.quantity+" = "+x.line_total+" روپے"}).join("\n")+"\n\nکل رقم: "+money(o.total)+"\nادائیگی: "+(o.payment_method==="online"?"آن لائن":"کیش آن ڈیلیوری")+"\nادائیگی کی حالت: "+(o.payment_status||"درج نہیں");
 if(o.payment_receipt_path){const signed=await db.storage.from("payment-receipts").createSignedUrl(o.payment_receipt_path,300);if(signed.error)alert("رسید نہیں کھل سکی: "+signed.error.message);else window.open(signed.data.signedUrl,"_blank","noopener");}
 if(o.payment_method==="online"){
  let ps=prompt("آن لائن ادائیگی کی تفصیل\nٹرانزیکشن ریفرنس: "+(o.payment_reference||"درج نہیں")+"\nادائیگی اسٹیٹس لکھیں: unpaid / pending_verification / paid / rejected",o.payment_status||"pending_verification");
  if(ps!==null&&ps.trim()!==""){
   ps=ps.trim().toLowerCase();if(!["unpaid","pending_verification","paid","rejected"].includes(ps))return alert("ادائیگی اسٹیٹس درست نہیں۔");
   let pr=await db.from("store_orders").update({payment_status:ps}).eq("id",id).select("id,payment_status").maybeSingle();
   if(pr.error)return alert("ادائیگی اسٹیٹس محفوظ نہیں ہوا: "+pr.error.message);
   if(!pr.data)return alert("ادائیگی اسٹیٹس محفوظ نہیں ہوا؛ ایڈمن اجازت یا آرڈر ریکارڈ چیک کریں۔");
   o.payment_status=pr.data.payment_status;
  }
 }
 const st=await chooseOrderStatus(o,details);
 if(st===null)return;
 const previousStatus=o.status;
 const saved=await db.rpc("admin_set_order_status",{p_order_id:id,p_status:st});
 if(saved.error)return alert("اسٹیٹس محفوظ نہیں ہوا: "+saved.error.message);
 if(!saved.data||!saved.data.length)return alert("اسٹیٹس محفوظ نہیں ہوا؛ ایڈمن اجازت یا آرڈر ریکارڈ چیک کریں۔");
 o.status=st;if(st==="delivered")o.stock_deducted=true;
 await renderAdminOrders();
 if(st==="delivered"){await loadStore();await renderAdminProducts();}
 if(st==="cancelled"&&previousStatus!=="cancelled"){
  const phone=String(o.phone||"").replace(/[^0-9+]/g,"");
  const isEnglish=o.customer_language==="en";
  const message=(isEnglish?[
   "Assalamu Alaikum "+(o.customer_name||"Dear Customer")+"!",
   "",
   "We sincerely apologize regarding your order "+(o.order_no||"")+". This collection has been sold out at our store, so we are unable to complete your order at this time. We are sorry for the inconvenience and hope to serve you again with our upcoming collection.",
   "",
   "Thank you for your understanding.",
   "LIBAAS E RAAHAT"
  ]:[
   "السلام علیکم "+(o.customer_name||"محترم گاہک")+" صاحب/صاحبہ!",
   "",
   "لباسِ راحت (LIBAAS E RAAHAT) سے آپ کے آرڈر نمبر "+(o.order_no||"")+" کے بارے میں معذرت خواہ ہیں۔ یہ کلیکشن دکان سے فروخت ہو چکی ہے، اس لیے فی الحال ہم آپ کا آرڈر مکمل نہیں کر سکتے۔ آپ کو ہونے والی زحمت کے لیے دل سے معذرت۔ ان شاء اللہ نئی کلیکشن میں آپ کی خدمت کریں گے۔",
   "",
   "شکریہ، لباسِ راحت"
  ]).join("\n");
  alert("آرڈر منسوخ ہوگیا۔ اب کسٹمر کے لیے معذرت کا SMS کھلے گا؛ براہِ کرم Messages میں Send ضرور دبائیں۔");
  if(phone.length>=10){window.location.href="sms:"+phone+"?body="+encodeURIComponent(message);}
  else alert("آرڈر منسوخ ہوگیا، لیکن اس میں درست موبائل نمبر موجود نہیں؛ کسٹمر کو الگ سے اطلاع دیں۔");
  return;
 }
 alert("آرڈر اسٹیٹس کامیابی سے محفوظ ہوگیا: "+labelsForStatus(st)+(st==="delivered"?"۔ اس آرڈر کا اسٹاک ایک مرتبہ مائنس کر دیا گیا ہے۔":""));
}
let adminNotificationChannel=null;
function urlBase64ToUint8Array(base64String){
 const padding="=".repeat((4-base64String.length%4)%4);
 const raw=atob((base64String+padding).split("-").join("+").split("_").join("/"));
 return Uint8Array.from([...raw].map(ch=>ch.charCodeAt(0)));
}
function showPushPermissionStatus(message){
 const el=document.getElementById("pushPermissionStatus");
 if(el)el.textContent=message;
}
async function requestAdminNotificationPermission(){
 if(!currentAdminUser)return alert("پہلے ایڈمن اکاؤنٹ سے لاگ اِن کریں۔");
 const secure=window.isSecureContext;
 const supported=("Notification" in window)&&("serviceWorker" in navigator)&&("PushManager" in window);
 if(!secure){const m="یہ صفحہ محفوظ HTTPS کنکشن پر نہیں کھلا۔ براہ کرم اصل لباسِ راحت ویب سائٹ Chrome میں کھولیں۔";showPushPermissionStatus(m);return alert(m);}
 if(!supported){const m="اس براؤزر یا اِن ایپ ونڈو میں Push Notifications دستیاب نہیں۔ لنک براہِ راست Google Chrome میں کھولیں۔";showPushPermissionStatus(m);return alert(m);}
 const permission=Notification.permission;
 showPushPermissionStatus("Chrome اجازت کی موجودہ حالت: "+(permission==="granted"?"Allow":permission==="denied"?"Block":"ابھی فیصلہ نہیں ہوا"));
 if(permission==="denied"){
  const m="Chrome نے اس ویب سائٹ کی نوٹیفکیشن اجازت پہلے سے Block کر رکھی ہے۔ اسی لیے Allow کا پاپ اَپ نہیں آتا۔ ویب سائٹ کے ایڈریس کے بائیں Site settings کھولیں، Notifications کو Allow کریں؛ اگر آپشن نہ ملے تو Chrome کی Settings > Site settings > All sites میں maqboolahmed241.github.io تلاش کرکے Clear & reset کریں۔ پھر ویب سائٹ دوبارہ کھول کر یہ بٹن دبائیں۔";
  showPushPermissionStatus("اجازت BLOCK ہے — Chrome Site Settings میں اسے Allow کرنا ضروری ہے۔");
  return alert(m);
 }
 if(permission!=="granted"){
  let asked;
  try{asked=await Notification.requestPermission();}
  catch(e){const m="Chrome اجازت کی درخواست نہیں دکھا سکا: "+(e.message||e);showPushPermissionStatus(m);return alert(m);}
  if(asked!=="granted"){
   const m="Chrome سے اجازت نہیں ملی۔ موجودہ حالت: "+asked+". اگر حالت Block ہو گئی ہے تو Site Settings میں جا کر Allow کریں۔";
   showPushPermissionStatus(m);return alert(m);
  }
 }
 try{
  const registration=await navigator.serviceWorker.register("./sw.js",{scope:"./"});
  await navigator.serviceWorker.ready;
  let subscription=await registration.pushManager.getSubscription();
  if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array("BDWcucU-eKNPgdPGPnaXq4W0eG1mrYw37EXjDq7BjANmNXhQtcLM3BAsb5iGNoMd0-Nk4ggEaCMvkjHgCUTfTbA")});
  const keys=subscription.toJSON().keys||{};
  const saved=await db.from("admin_push_subscriptions").upsert({user_id:currentAdminUser.id,endpoint:subscription.endpoint,p256dh:keys.p256dh,auth:keys.auth,updated_at:new Date().toISOString()},{onConflict:"user_id,endpoint"});
  if(saved.error)throw saved.error;
  showPushPermissionStatus("نوٹیفکیشن Allow ہیں اور اس موبائل کی سبسکرپشن محفوظ ہوگئی ہے۔");
  alert("موبائل نوٹیفکیشن کامیابی سے فعال ہوگیا۔");
 }catch(e){
  console.error("Push setup failed",e);
  const m="اجازت Allow ہے، لیکن سبسکرپشن محفوظ نہیں ہوئی: "+(e.message||"نامعلوم خرابی");
  showPushPermissionStatus(m);alert(m);
 }
}
async function renderAdminNotifications(){
 const el=document.getElementById("adminNotificationsList");if(!el||!currentAdminUser)return;
 const r=await db.from("admin_notifications").select("*").eq("user_id",currentAdminUser.id).order("created_at",{ascending:false}).limit(100);
 if(r.error){el.textContent="نوٹیفکیشن لوڈ نہیں ہوئے: "+r.error.message;return}
 const rows=r.data||[],unread=rows.filter(x=>!x.read_at).length,b=document.getElementById("unreadNotificationCount");if(b)b.textContent=unread;
 el.innerHTML=rows.map(x=>'<div class="admin-item '+(!x.read_at?'order-progress':'')+'"><span><b>'+esc(x.title)+'</b><br>'+esc(x.body)+'<br><small>'+esc(new Date(x.created_at).toLocaleString("ur-PK"))+'</small></span><span>'+(x.read_at?'✓ پڑھا ہوا':'<button class="smallbtn" onclick="markNotificationRead(&quot;'+x.id+'&quot;)">پڑھ لیا</button>')+'</span></div>').join("")||'<p class="muted">ابھی کوئی نوٹیفکیشن نہیں آیا۔</p>';
}
async function markNotificationRead(id){
 const r=await db.from("admin_notifications").update({read_at:new Date().toISOString()}).eq("id",id).eq("user_id",currentAdminUser.id);
 if(r.error)return alert("نوٹیفکیشن اپ ڈیٹ نہیں ہوا: "+r.error.message);
 await renderAdminNotifications();
}
async function markAllNotificationsRead(){
 if(!currentAdminUser)return;
 const r=await db.from("admin_notifications").update({read_at:new Date().toISOString()}).eq("user_id",currentAdminUser.id).is("read_at",null);
 if(r.error)return alert("اپ ڈیٹ نہیں ہوا: "+r.error.message);
 await renderAdminNotifications();
}
function subscribeAdminNotifications(){
 if(!db||!currentAdminUser)return;
 if(adminNotificationChannel)db.removeChannel(adminNotificationChannel);
 const uid=currentAdminUser.id;
 adminNotificationChannel=db.channel("admin-notifications-"+uid).on("postgres_changes",{event:"INSERT",schema:"public",table:"admin_notifications",filter:"user_id=eq."+uid},function(payload){
  const n=payload.new||{};
  const toast=document.createElement("div");toast.textContent=(n.title||"نیا نوٹیفکیشن")+" — "+(n.body||"");toast.style.cssText="position:fixed;z-index:100;top:15px;left:12px;right:12px;background:#3b241d;color:#fff7eb;padding:14px 18px;border-radius:14px;box-shadow:0 8px 30px #0004;text-align:center";document.body.appendChild(toast);setTimeout(()=>toast.remove(),7000);
  // Background/system notifications are delivered by the service worker push event.
  renderAdminNotifications();
 }).subscribe();
}
function labelsForStatus(st){return {delivered:"ڈیلیور ہوگیا",shipped:"بھیج دیا گیا",packed:"پیک ہوگیا",confirmed:"کنفرم",pending:"نیا آرڈر",cancelled:"منسوخ",returned:"واپس ہوگیا",refunded:"رقم واپس کردی گئی"}[st]||st}

renderProducts();updateCount();

function detectTrafficSource(){
 const allowed=["facebook","tiktok","whatsapp","friendline"];
 try{
  const params=new URLSearchParams(location.search);
  const tagged=(params.get("utm_source")||params.get("source")||params.get("src")||"").toLowerCase().replace(/[^a-z]/g,"");
  if(allowed.includes(tagged))return tagged;
  const ref=(document.referrer||"").toLowerCase();
  if(/facebook|fb\.com|fb\.watch/.test(ref))return "facebook";
  if(/tiktok/.test(ref))return "tiktok";
  if(/whatsapp|wa\.me/.test(ref))return "whatsapp";
  if(/friendline/.test(ref))return "friendline";
  return ref?"other":"direct";
 }catch(e){return "direct";}
}
function socialTrackingUrl(source){
 const u=new URL(location.origin+location.pathname);
 u.searchParams.set("utm_source",source);
 u.searchParams.set("utm_medium","social");
 u.searchParams.set("utm_campaign","libaas_e_rahat_share");
 return u.toString();
}
async function copySocialShareLink(source){
 const url=socialTrackingUrl(source);
 try{
  if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(url);alert("ٹریکنگ لنک کاپی ہوگیا۔ اسے "+source+" پر شیئر کریں۔");}
  else{window.prompt("یہ لنک کاپی کرکے شیئر کریں:",url);}
 }catch(e){window.prompt("یہ لنک کاپی کرکے شیئر کریں:",url);}
}
async function renderSocialTrafficReport(){
 const box=document.getElementById("socialTrafficRows");
 if(!box)return;
 box.innerHTML="<p class='muted'>سوشل میڈیا رپورٹ لوڈ ہو رہی ہے…</p>";
 const r=await db.rpc("get_store_visitor_sources");
 if(r.error){box.innerHTML="<p class='muted'>سوشل میڈیا رپورٹ دستیاب نہیں: "+String(r.error.message||"")+" </p>";return;}
 const rows=Array.isArray(r.data)?r.data:[];
 const names={facebook:"Facebook",tiktok:"TikTok",whatsapp:"WhatsApp",friendline:"Friend Line",direct:"Direct / براہِ راست",other:"Other / دیگر"};
 const by={};rows.forEach(x=>by[x.traffic_source]=x);
 const order=["facebook","tiktok","whatsapp","friendline","direct","other"];
 box.innerHTML=order.map(function(k){
  const x=by[k]||{};
  return "<div class='admin-item' style='display:flex;justify-content:space-between;gap:8px;align-items:center;margin:7px 0'><span>"+names[k]+"</span><strong>"+Number(x.total_visits||0).toLocaleString("en-PK")+" <small style='font-weight:normal'>وزٹس · "+Number(x.unique_browsers||0).toLocaleString("en-PK")+" براؤزر</small></strong></div>";
 }).join("");
}
async function recordStoreVisit(){
 try{
  if(location.hash.indexOf("admin")!==-1)return;
  let visitorId=localStorage.getItem("lr_visitor_id");
  if(!visitorId){
   visitorId=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():"v-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
   localStorage.setItem("lr_visitor_id",visitorId);
  }
  const path=(location.pathname||"/").slice(0,160);
  const trafficSource=detectTrafficSource();
  const result=await db.from("store_visits").insert({visitor_id:visitorId,page_path:path,traffic_source:trafficSource});
  if(result.error)console.warn("Anonymous visit could not be recorded:",result.error.message);
 }catch(e){console.warn("Visitor tracking unavailable:",e);}
}
async function renderVisitorStats(){
 const status=document.getElementById("visitorStatsStatus");
 if(currentAdminRole!=="owner"&&currentAdminRole!=="admin")return;
 if(status)status.textContent="رپورٹ لوڈ ہو رہی ہے…";
 const r=await db.rpc("get_store_visitor_stats");
 if(r.error){if(status)status.textContent="رپورٹ لوڈ نہیں ہوئی: "+r.error.message;return}
 const x=Array.isArray(r.data)?r.data[0]:r.data;
 if(!x){if(status)status.textContent="ابھی کوئی وزٹ ریکارڈ نہیں ہوا۔";return}
 [["visitorTotal","total_visits"],["visitorUnique","unique_visitors"],["visitorToday","today_visits"],["visitorWeek","last_7_days"],["visitorMonth","last_30_days"]].forEach(function(pair){
  const el=document.getElementById(pair[0]);if(el)el.textContent=Number(x[pair[1]]||0).toLocaleString("en-PK");
 });
 await renderSocialTrafficReport();
 if(status)status.textContent="رپورٹ تازہ ہوگئی۔";
}
async function renderAdminStoreStats(){
 const status=document.getElementById("storeStatsStatus");
 if(currentAdminRole!=="owner"&&currentAdminRole!=="admin")return;
 if(status)status.textContent="اعدادوشمار لوڈ ہو رہے ہیں…";
 const ids=["adminGrowthOrders","adminGrowthCustomers","adminGrowthSuits","adminGrowthFeedback"];
 try{
  const result=await db.from("store_public_stats").select("completed_orders,unique_customers,suits_sold,feedback_received").single();
  if(result.error)throw result.error;
  const values=[result.data.completed_orders,result.data.unique_customers,result.data.suits_sold,result.data.feedback_received];
  ids.forEach(function(id,i){const el=document.getElementById(id);if(el)el.textContent=Number(values[i]||0).toLocaleString("en-US");});
  if(status)status.textContent="اعدادوشمار تازہ ہوگئے۔";
 }catch(e){console.warn("Admin store statistics unavailable:",e);ids.forEach(function(id){const el=document.getElementById(id);if(el)el.textContent="—";});if(status)status.textContent="اعدادوشمار لوڈ نہیں ہوئے: "+(e.message||"دوبارہ کوشش کریں");}
}

const BRAND_ROTATING_MESSAGES=[
 ["لباسِ راحت — آپ کی پسند، آپ کے گھر تک!","LIBAAS E RAAHAT — Your choice, delivered to your home!","gold"],
 ["آپ کی خوبصورتی، ہمارے خوبصورت انتخاب کے ساتھ۔","Your beauty, complemented by our beautiful selections.","rose"],
 ["نئی کلیکشن، نئے انداز — صرف آپ کے لیے۔","A new collection, a fresh style — just for you.","plum"],
 ["گھر بیٹھے اپنی پسند کا لباس منتخب کریں اور آرڈر منگوائیں۔","Choose your favourite outfit and order it from the comfort of home.","green"],
 ["ہر لباس میں نفاست، ہر انتخاب میں خوبصورتی۔","Elegance in every outfit, beauty in every choice.","blue"],
 ["آپ کا اعتماد ہمارا فخر، آپ کی خوشی ہماری کامیابی۔","Your trust is our pride; your happiness is our success.","copper"],
 ["لباس ایسا جو آپ کے انداز کو خاص بنا دے۔","Outfits that make your personal style special.","gold"],
 ["خوبصورت ملبوسات کی دنیا میں خوش آمدید!","Welcome to the world of beautiful outfits!","rose"],
 ["آپ کی پسند، ہماری ترجیح — لباسِ راحت۔","Your choice is our priority — LIBAAS E RAAHAT.","plum"],
 ["اپنے ہر دن کو بنائیں مزید خوبصورت۔","Make every day a little more beautiful.","green"],
 ["معیار، نفاست اور اعتماد — ایک ہی جگہ۔","Quality, elegance and confidence — all in one place.","blue"],
 ["اپنی پسند کی کلیکشن دیکھیں، آرڈر کریں، گھر منگوائیں۔","Explore your favourite collection, order online and get it delivered.","copper"],
 ["ہر خاص لمحے کے لیے ایک خوبصورت انتخاب۔","A beautiful choice for every special moment.","gold"],
 ["خریداری اب آسان — بس اپنی پسند منتخب کریں۔","Shopping is easy — simply choose what you love.","rose"],
 ["آپ کے انداز کی خوبصورتی، ہماری پہچان۔","The beauty of your style is our signature.","plum"],
 ["لباسِ راحت کے ساتھ نفاست کا نیا احساس۔","Experience a new level of elegance with LIBAAS E RAAHAT.","green"],
 ["آپ کی محبت اور اعتماد ہی ہماری اصل کامیابی ہے۔","Your love and trust are our greatest success.","blue"],
 ["آج ہی ہماری کلیکشن دریافت کریں — آپ کے لیے خاص۔","Discover our collection today — selected especially for you.","copper"]
];
let brandMessageIndex=0;
function updateBrandMessageLanguage(){
 const box=document.getElementById("brandMessageRotator"),text=document.getElementById("brandMessageText");
 if(!box||!text)return;
 const item=BRAND_ROTATING_MESSAGES[brandMessageIndex%BRAND_ROTATING_MESSAGES.length];
 box.className="message-rotator message-tone-"+item[2];
 text.textContent=item[document.documentElement.lang==="en"?1:0];
}
function localizeTopNotice(value,language){
 const source=String(value||"").trim();
 if(!source)return "";
 if(/پاکستان بھر میں ڈیلیوری دستیاب ہے|لباسِ راحت.*آپ کا پسندیدہ لباس، آپ کی دہلیز تک|Delivery available across Pakistan|Pakistan-wide delivery/i.test(source)||/نبی سر روڈ میں ڈیلیوری دستیاب ہے|Delivery is available in Nabi Sar Road/i.test(source)){
  return language==="en"?"🇵🇰 Delivery available across Pakistan | Your favourite outfits, delivered to your doorstep":"🇵🇰 لباسِ راحت — پاکستان بھر میں ڈیلیوری دستیاب ہے | آپ کا پسندیدہ لباس، آپ کی دہلیز تک";
 }
 return source;
}
function renderTopNotice(){
 const notice=document.getElementById("topNotice");
 if(notice)notice.textContent=localizeTopNotice(settings.top_notice||"🇵🇰 لباسِ راحت — پاکستان بھر میں ڈیلیوری دستیاب ہے | آپ کا پسندیدہ لباس، آپ کی دہلیز تک",document.documentElement.lang||"ur");
}
function startBrandMessageRotator(){
 const box=document.getElementById("brandMessageRotator");
 if(!box||box.dataset.started==="yes")return;
 box.dataset.started="yes";updateBrandMessageLanguage();
 window.setInterval(function(){
  if(document.hidden)return;
  brandMessageIndex=(brandMessageIndex+1)%BRAND_ROTATING_MESSAGES.length;
  box.classList.add("is-changing");updateBrandMessageLanguage();box.classList.add("is-changing");
  window.setTimeout(function(){box.classList.remove("is-changing")},550);
 },30000);
}
async function startStore(){
 try{
  if("serviceWorker" in navigator && window.isSecureContext){navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(function(e){console.warn("Store app service worker registration:",e);});}
  if(!window.supabase) await loadSupabaseFallback();
  db=window.supabase.createClient(SB_URL,SB_KEY);
  // Capture referral only after the Supabase client is ready.
  affiliateReferralCapture = captureAffiliateReferral();
  // Record the visit immediately after the Supabase client is ready.
  // Do not wait for product/store loading: a slow or failed catalog request
  // must not prevent the visitor counter from recording this page view.
  void recordStoreVisit();
  await loadStore();
    await refreshAdminNav();
  db.auth.onAuthStateChange(function(){setTimeout(refreshAdminNav,0)});
  if(location.hash==="#admin-login"){openAdmin()}
 }catch(e){
  console.error(e);
  document.getElementById("products").innerHTML="<p class=muted>اسٹور کنیکٹ نہیں ہو سکا۔ انٹرنیٹ چیک کرکے دوبارہ کھولیں۔</p>";
  alert("اسٹور ڈیٹا کنیکٹ نہیں ہوا۔ انٹرنیٹ چیک کرکے صفحہ دوبارہ کھولیں۔");
 }
}
function loadSupabaseFallback(){
 return new Promise(function(resolve,reject){
  let x=document.createElement("script");
  x.src="https://unpkg.com/@supabase/supabase-js@2.57.4/dist/umd/supabase.min.js";
  let t=setTimeout(function(){reject(new Error("Supabase library timeout"))},12000);
  x.onload=function(){clearTimeout(t);resolve()};
  x.onerror=function(){clearTimeout(t);reject(new Error("Supabase library unavailable"))};
  document.head.appendChild(x);
 });
}
startBrandMessageRotator();
startStore();

let deferredInstallPrompt=null;
function isStoreInstalled(){
 return (window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)||window.navigator.standalone===true;
}
function syncInstallButton(){
 const btn=document.getElementById("installAppBtn");
 if(!btn)return;
 if(isStoreInstalled()){
  btn.classList.add("hidden");
  btn.disabled=true;
  return;
 }
 btn.classList.remove("hidden");
 btn.disabled=false;
 btn.textContent="ایپ انسٹال کریں";
}
window.addEventListener("beforeinstallprompt",function(event){
 event.preventDefault();
 deferredInstallPrompt=event;
 syncInstallButton();
});
window.addEventListener("appinstalled",function(){
 deferredInstallPrompt=null;
 const btn=document.getElementById("installAppBtn");
 if(btn)btn.classList.add("hidden");
});
if(window.matchMedia){
 const displayMode=window.matchMedia("(display-mode: standalone)");
 if(displayMode.addEventListener)displayMode.addEventListener("change",syncInstallButton);
}
window.addEventListener("pageshow",syncInstallButton);
function installStoreApp(){
 if(isStoreInstalled()){syncInstallButton();return;}
 if(deferredInstallPrompt){
  deferredInstallPrompt.prompt();
  deferredInstallPrompt.userChoice.then(function(choice){
   deferredInstallPrompt=null;
   if(choice&&choice.outcome==="accepted"){const btn=document.getElementById("installAppBtn");if(btn)btn.classList.add("hidden");}
  }).catch(function(e){console.warn("Install prompt:",e);});
  return;
 }
 alert("Chrome میں اوپر تین نقطے ⋮ دبائیں، پھر 'Install app' یا 'Add to Home screen' منتخب کریں۔");
}
syncInstallButton();

;

const STORE_LANG_TEXT={
en:{topNotice:"🇵🇰 Delivery available across Pakistan | Your favourite outfits, delivered to your doorstep",brandTag:"Elegance, style and confidence",navHome:"Home",navCollection:"Collection",navAbout:"About Us",installApp:"Install App",admin:"Admin",cart:"Cart",heroKicker:"A Collection of Elegance",heroBrand:"LIBAAS E RAAHAT",heroLabel:"LIBAAS E RAAHAT PRESENTS",heroTitle:"Your Beauty,<br><em>Your Own Style</em>",heroText:"Beautifully selected outfits to make every day special and every occasion memorable.",discover:"Discover Collection",yourCart:"Your Cart",heroFoot:"Quality, elegance and confidence — all in one place",promise1:"Curated Collection",promise1s:"For every style",promise2:"Easy Ordering",promise2s:"Simple and secure shopping",promise3:"Personal Care",promise3s:"Your trust is our priority",collectionTitle:"Our Collection",collectionSub:"Choose an outfit you love",aboutTitle:"Your Trust, Our Priority",aboutSub:"Easy shopping with personal care",socialFollowTitle:"Follow us on social media",socialFollowText:"Visit our pages for the latest LIBAAS E RAAHAT collections and promotions"},
ur:{topNotice:"🇵🇰 لباسِ راحت — پاکستان بھر میں ڈیلیوری دستیاب ہے | آپ کا پسندیدہ لباس، آپ کی دہلیز تک",brandTag:"خوبصورتی، نفاست اور اعتماد",navHome:"ہوم",navCollection:"کلیکشن",navAbout:"ہمارے بارے میں",installApp:"ایپ انسٹال کریں",admin:"ایڈمن",cart:"کارٹ",heroKicker:"نفاست بھری کلیکشن",heroBrand:"لباسِ راحت",heroLabel:"لباسِ راحت پیش کرتا ہے",heroTitle:"آپ کی خوبصورتی،<br><em>آپ کے اپنے انداز میں</em>",heroText:"نفاست سے منتخب کیے گئے خوبصورت ملبوسات — ہر دن کو خاص بنانے کے لیے، اور ہر خاص لمحے کو یادگار بنانے کے لیے۔",discover:"کلیکشن دریافت کریں",yourCart:"آپ کا کارٹ",heroFoot:"معیار، نفاست اور اعتماد — ایک ہی جگہ",promise1:"منتخب کلیکشن",promise1s:"ہر انداز کے لیے",promise2:"آسان آرڈر",promise2s:"سادہ اور محفوظ خریداری",promise3:"ذاتی توجہ",promise3s:"آپ کا اعتماد ہماری ترجیح",collectionTitle:"ہماری کلیکشن",collectionSub:"اپنی پسند کا لباس منتخب کریں",aboutTitle:"آپ کا اعتماد، ہماری ترجیح",aboutSub:"آسان خریداری اور ذاتی توجہ کے ساتھ",socialFollowTitle:"ہمیں سوشل میڈیا پر فالو کریں",socialFollowText:"لباسِ راحت کی نئی کلیکشن اور پروموشنز کے لیے ہمارے پیجز وزٹ کریں"},
sd:{topNotice:"نبي سر روڊ ۾ ڊيليوري موجود آهي — شروعاتي ڊيليوري چارج 150 رپيا",brandTag:"خوبصورتي، نفاست ۽ اعتماد",navHome:"گهر",navCollection:"ڪليڪشن",navAbout:"اسان بابت",installApp:"ايپ انسٽال ڪريو",admin:"ايڊمن",cart:"ڪارٽ",heroKicker:"نفاست ڀري ڪليڪشن",heroBrand:"لباسِ راحت",heroLabel:"لباسِ راحت پيش ڪري ٿو",heroTitle:"توهان جي خوبصورتي،<br><em>توهان جي پنهنجي انداز ۾</em>",heroText:"نفاست سان چونڊيل خوبصورت ڪپڙا — هر ڏينهن کي خاص ۽ هر موقعي کي يادگار بڻائڻ لاءِ.",discover:"ڪليڪشن ڏسو",yourCart:"توهان جو ڪارٽ",heroFoot:"معيار، نفاست ۽ اعتماد — سڀ هڪ هنڌ",promise1:"چونڊيل ڪليڪشن",promise1s:"هر انداز لاءِ",promise2:"آسان آرڊر",promise2s:"سادي ۽ محفوظ خريداري",promise3:"ذاتي خيال",promise3s:"توهان جو اعتماد اسان جي ترجيح",collectionTitle:"اسان جي ڪليڪشن",collectionSub:"پنهنجي پسند جو لباس چونڊيو",aboutTitle:"توهان جو اعتماد، اسان جي ترجيح",aboutSub:"آسان خريداري ۽ ذاتي خيال سان",socialFollowTitle:"سوشل ميڊيا تي اسان کي فالو ڪريو",socialFollowText:"لباسِ راحت جي نئين ڪليڪشن ۽ پروموشنز لاءِ اسان جا پيج ڏسو"}
};


const STORE_ATTRIBUTE_SOURCE=new WeakMap();
const STORE_ATTRIBUTE_TRANSLATIONS={
"سوٹ کا نام، کپڑا یا کوڈ لکھیں":{en:"Search by suit name, fabric or code"},
"آپ کا نام (اختیاری)":{en:"Your Name (Optional)",sd:"توهان جو نالو (اختياري)"},
"آپ کا ای میل ایڈریس":{en:"Your Email Address",sd:"توهان جو اي ميل پتو"},
"اپنا نام":{en:"Your Name",sd:"پنهنجو نالو"},
"مثلاً LR-XXXXXXXX":{en:"e.g. LR-XXXXXXXX",sd:"مثال طور LR-XXXXXXXX"},
"آپ کو کیا مسئلہ پیش آیا یا ویب سائٹ میں کیا بہتری چاہتے ہیں؟":{en:"Describe the issue or improvement you suggest for the website",sd:"ويب سائيٽ بابت مسئلو يا بهتري جي صلاح لکو"},
"سوٹ کا نام":{en:"Suit Name",sd:"سوٽ جو نالو"},
"پورا نام درج کریں":{en:"Enter Full Name",sd:"پورو نالو لکو"},
"گھر نمبر، گلی، محلہ وغیرہ":{en:"House number, street, area, etc.",sd:"گهر نمبر، گهٽي، پاڙو وغيره"},
"ٹرانزیکشن آئی ڈی درج کریں":{en:"Enter Transaction ID",sd:"ٽرانزيڪشن آءِ ڊي لکو"},
"آپ کا ای میل":{en:"Your Email",sd:"توهان جو اي ميل"},
"محفوظ پاس ورڈ":{en:"Secure Password",sd:"محفوظ پاسورڊ"},
"مثلاً پرنٹڈ لان سوٹ":{en:"e.g. Printed Lawn Suit",sd:"مثال طور پرنٽڊ لان سوٽ"},
"مثلاً 2500":{en:"e.g. 2500",sd:"مثال طور 2500"},
"سوٹ کا مختصر اور دلکش تعارف":{en:"A short, attractive suit description",sd:"سوٽ جو مختصر ۽ دلڪش تعارف"},
"مثلاً پریمیم لان کاٹن":{en:"e.g. Premium Lawn Cotton",sd:"مثال طور پريميئم لان ڪاٽن"},
"مثلاً نفیس ایمبرائیڈری":{en:"e.g. Elegant Embroidery",sd:"مثال طور نفيس ايمبرائيڊري"},
"مثلاً شرٹ + ٹراؤزر + دوپٹہ":{en:"e.g. Shirt + Trousers + Dupatta",sd:"مثال طور شرٽ + ٽرائوزر + دوپٽو"},
"مثلاً گرمیوں اور روزمرہ استعمال کے لیے":{en:"e.g. For summer and everyday wear",sd:"مثال طور اونهاري ۽ روزاني استعمال لاءِ"},
"مثلاً LR-A1B2C3D4 یا سوٹ کا نام":{en:"e.g. LR-A1B2C3D4 or suit name",sd:"مثال طور LR-A1B2C3D4 يا سوٽ جو نالو"},
"اپنا واٹس ایپ نمبر درج کریں":{en:"Enter your WhatsApp number",sd:"پنهنجو واٽس ايپ نمبر لکو"},
"اختیاری":{en:"Optional",sd:"اختياري"},
"مثلاً پاکستان بھر میں ڈیلیوری دستیاب ہے":{en:"e.g. Delivery available across Pakistan",sd:"مثال طور سڄي پاڪستان ۾ ڊيليوري موجود آهي"},
"ای میل درج کریں":{en:"Enter Email",sd:"اي ميل لکو"},
"شہر / علاقہ":{en:"City / Area",sd:"شهر / علائقو"},
"فیس":{en:"Fee",sd:"فيس"},
"تصویری سلائیڈ منتخب کریں":{en:"Select Image Slide",sd:"تصويري سلائيڊ چونڊيو"},
"ای میل منتخب کریں":{en:"Select Email",sd:"اي ميل چونڊيو"},
"فیڈبیک اسٹیٹس":{en:"Feedback Status",sd:"راءِ جي حالت"},
"ایزی پیسہ / جاز کیش / بینک":{en:"Easypaisa / JazzCash / Bank",sd:"ايزي پيسا / جاز ڪيش / بئنڪ"}
};
function applyStoreAttributeTranslations(language){
 document.querySelectorAll("[placeholder],[title],[aria-label]").forEach(function(el){
  let saved=STORE_ATTRIBUTE_SOURCE.get(el);
  if(!saved){saved={};["placeholder","title","aria-label"].forEach(function(a){if(el.hasAttribute(a))saved[a]=el.getAttribute(a);});STORE_ATTRIBUTE_SOURCE.set(el,saved);}
  ["placeholder","title","aria-label"].forEach(function(a){if(saved[a]===undefined)return;const original=saved[a],entry=STORE_ATTRIBUTE_TRANSLATIONS[original];el.setAttribute(a,language==="ur"?original:(entry&&entry[language]||original));});
 });
}
const STORE_TEXT_SOURCE=new WeakMap();
const STORE_NODE_TRANSLATIONS={
"✦ ان شاء اللہ، آپ کا آرڈر 7 ورکنگ ڈیز کے اندر ڈیلیور کر دیا جائے گا۔":{en:"✦ Insha’Allah, your order will be delivered within 7 working days."},
"اپنے آرڈر کا سفر دیکھیں":{en:"Track Your Order"},
"آرڈر نمبر اور وہی موبائل نمبر درج کریں جو آرڈر کرتے وقت دیا تھا":{en:"Enter your order number and the mobile number used when placing the order"},
"آرڈر کی تازہ صورتحال":{en:"Your Latest Order Update"},
"آرڈر نمبر":{en:"Order Number"},
"موبائل نمبر":{en:"Mobile Number"},
"آرڈر کا اسٹیٹس دیکھیں":{en:"Track Order Status"},
"آپ کے اعتماد کا شکریہ 🌸":{en:"Thank you for trusting us 🌸"},
"اپنا آرڈر ٹریک کریں":{en:"Track Your Order"},
"مثلاً LR-XXXXXXXX":{en:"e.g. LR-XXXXXXXX"},
"03XXXXXXXXX":{en:"03XXXXXXXXX"},

"پراڈکٹ تلاش کریں":{en:"Search Products"},
"🔍 تلاش کریں":{en:"🔍 Search"},
"🛒 شاپنگ کارٹ":{en:"🛒 Shopping Cart"},
"🛒 کارٹ میں ڈالیں +":{en:"🛒 Add to Cart +"},
"🛒 کارٹ میں شامل کریں":{en:"🛒 Add to Cart"},
"لباسِ راحت — آپ کی پسند، آپ کے گھر تک!":{en:"LIBAAS E RAAHAT — Your choice, delivered to your home!",sd:"لباسِ راحت — توهان جي پسند، توهان جي گهر تائين!"},
"لباس پہننے کا خوبصورت انداز":{en:"A beautiful way to dress",sd:"لباس پائڻ جو خوبصورت انداز"},
"نئی کلیکشن خاص آپ کے لیے":{en:"A new collection, just for you",sd:"نئين ڪليڪشن، خاص توهان لاءِ"},
"ہر دن کے لیے نفاست":{en:"Elegance for every day",sd:"هر ڏينهن لاءِ نفاست"},
"تمام کلیکشن":{en:"All Collections",sd:"سڀ ڪليڪشن"},
"لان کاٹن":{en:"Lawn Cotton",sd:"لان ڪاٽن"},
"کاٹن":{en:"Cotton",sd:"ڪاٽن"},
"شنیل":{en:"Chenille",sd:"شينل"},
"بانا ڈورا":{en:"Bana Dora",sd:"بانا ڊورا"},
"ریڈی ٹو وئیر":{en:"Ready to Wear",sd:"ريڊي ٽو ويئر"},
"گھر کی سلی ہوئی کلیکشن":{en:"Home-Stitched Collection",sd:"گهر ۾ سِبيل ڪليڪشن"},
"ننھے ستارے — بچوں کے سوٹ":{en:"Little Stars — Kids' Suits",sd:"ننڍڙا ستارا — ٻارن جا سوٽ"},
"فارمل":{en:"Formal",sd:"فارمل"},
"کیمبرک":{en:"Cambric",sd:"ڪيمبرڪ"},
"کھدر":{en:"Khaddar",sd:"کدر"},
"نفاست اور معیار کا خیال":{en:"Carefully selected quality and elegance",sd:"نفاست ۽ معيار جو خاص خيال"},
"پاکستان بھر میں ڈیلیوری":{en:"Delivery Across Pakistan",sd:"سڄي پاڪستان ۾ ڊيليوري"},
"ہر شہر اور علاقے تک پارسل":{en:"Parcels delivered across cities and areas",sd:"هر شهر ۽ علائقي تائين پارسل"},
"آسان آرڈر":{en:"Easy Ordering",sd:"آسان آرڊر"},
"کیش آن ڈیلیوری کی سہولت":{en:"Cash on Delivery Available",sd:"ڪيش آن ڊيليوري جي سهولت"},
"لباسِ راحت — خوبصورتی جو آپ کے انداز کو مکمل کرے۔":{en:"LIBAAS E RAAHAT — Beauty that completes your style.",sd:"لباسِ راحت — خوبصورتي جيڪا توهان جي انداز کي مڪمل ڪري."},
"رابطہ اور آرڈر":{en:"Contact & Orders",sd:"رابطو ۽ آرڊر"},
"واٹس ایپ نمبر ایڈمن سیٹنگ میں شامل کیا جا سکتا ہے۔":{en:"The WhatsApp number can be added in Admin Settings.",sd:"واٽس ايپ نمبر ايڊمن سيٽنگز ۾ شامل ڪري سگهجي ٿو."},
"نئی کلیکشن کی خبر سب سے پہلے پائیں":{en:"Be the first to hear about our new collection",sd:"اسان جي نئين ڪليڪشن جي خبر سڀ کان پهرين حاصل ڪريو"},
"لباسِ راحت کی نئی کلیکشن، خوبصورت ڈیزائن اور خصوصی اپ ڈیٹس اپنے ای میل پر حاصل کریں۔":{en:"Get our latest collection, beautiful designs and special updates by email.",sd:"لباسِ راحت جي نئين ڪليڪشن، خوبصورت ڊيزائن ۽ خاص اپڊيٽس اي ميل تي حاصل ڪريو."},
"سبسکرائب کریں":{en:"Subscribe",sd:"سبسڪرائب ڪريو"},
"نئی کلیکشن کی اطلاع آن کریں":{en:"Turn on new collection alerts",sd:"نئين ڪليڪشن جون اطلاعون آن ڪريو"},
"نئی کلیکشن کی اطلاع موبائل پر حاصل کرنے کے لیے اجازت دیں۔":{en:"Allow notifications to receive new collection alerts on your phone.",sd:"موبائل تي نئين ڪليڪشن جون اطلاعون حاصل ڪرڻ لاءِ اجازت ڏيو."},
"مدد اور فیڈبیک":{en:"Help & Feedback",sd:"مدد ۽ راءِ"},
"مدد، شکایت اور فیڈبیک":{en:"Help, Complaints & Feedback",sd:"مدد، شڪايت ۽ راءِ"},
"آپ کی رائے ہمارے لیے اہم ہے۔":{en:"Your feedback matters to us.",sd:"توهان جي راءِ اسان لاءِ اهم آهي."},
"اپنی شکایت یا تجویز یہاں بھیجیں، یہ ایڈمن پینل میں محفوظ ہوگی۔":{en:"Send your complaint or suggestion here. It will be saved in the Admin Panel.",sd:"پنهنجي شڪايت يا صلاح هتي موڪليو؛ اها ايڊمن پينل ۾ محفوظ ٿيندي."},
"آپ کا نام":{en:"Your Name",sd:"توهان جو نالو"},
"موبائل نمبر":{en:"Mobile Number",sd:"موبائل نمبر"},
"آرڈر نمبر (اگر موجود ہو)":{en:"Order Number (if available)",sd:"آرڊر نمبر (جيڪڏهن موجود هجي)"},
"موضوع":{en:"Subject",sd:"موضوع"},
"بہتری کی تجویز":{en:"Suggestion",sd:"بهتري لاءِ صلاح"},
"شکایت":{en:"Complaint",sd:"شڪايت"},
"آرڈر کا مسئلہ":{en:"Order Issue",sd:"آرڊر جو مسئلو"},
"ڈیلیوری":{en:"Delivery",sd:"ڊيليوري"},
"ادائیگی":{en:"Payment",sd:"ادائيگي"},
"دیگر":{en:"Other",sd:"ٻيا"},
"ریٹنگ دینا اختیاری ہے":{en:"Rating is optional",sd:"ريٽنگ ڏيڻ اختياري آهي"},
"بہت اچھا":{en:"Excellent",sd:"تمام سٺو"},
"اچھا":{en:"Good",sd:"سٺو"},
"مناسب":{en:"Fair",sd:"مناسب"},
"کمزور":{en:"Poor",sd:"ڪمزور"},
"بہت خراب":{en:"Very Poor",sd:"تمام خراب"},
"اپنی بات تفصیل سے لکھیں":{en:"Write your message in detail",sd:"پنهنجو پيغام تفصيل سان لکو"},
"فیڈبیک جمع کریں":{en:"Submit Feedback",sd:"راءِ جمع ڪريو"},
"واٹس ایپ ہیلپ سینٹر":{en:"WhatsApp Help Center",sd:"واٽس ايپ مدد مرڪز"},
"بند کریں":{en:"Close",sd:"بند ڪريو"},
"آپ کا شاپنگ کارٹ":{en:"Your Shopping Cart",sd:"توهان جو شاپنگ ڪارٽ"},
"سب ٹوٹل":{en:"Subtotal",sd:"ذيلي ڪل"},
"ڈیلیوری چارج":{en:"Delivery Charge",sd:"ڊيليوري چارج"},
"کل رقم":{en:"Grand Total",sd:"ڪل رقم"},
"شہر / ڈیلیوری کا علاقہ":{en:"City / Delivery Area",sd:"شهر / ڊيليوري جو علائقو"},
"شہر منتخب کریں":{en:"Select City",sd:"شهر چونڊيو"},
"مکمل پتہ":{en:"Full Address",sd:"مڪمل پتو"},
"ادائیگی کا طریقہ":{en:"Payment Method",sd:"ادائيگي جو طريقو"},
"کیش آن ڈیلیوری":{en:"Cash on Delivery",sd:"ڪيش آن ڊيليوري"},
"آن لائن ادائیگی":{en:"Online Payment",sd:"آن لائن ادائيگي"},
"اکاؤنٹ منتخب کریں":{en:"Select Account",sd:"اڪائونٽ چونڊيو"},
"ٹرانزیکشن ریفرنس":{en:"Transaction Reference",sd:"ٽرانزيڪشن ريفرنس"},
"آرڈر کنفرم کریں":{en:"Confirm Order",sd:"آرڊر جي تصديق ڪريو"},
"اسٹور ایڈمن پینل":{en:"Store Admin Panel",sd:"اسٽور ايڊمن پينل"},
"ایڈمن ای میل":{en:"Admin Email",sd:"ايڊمن اي ميل"},
"پاس ورڈ":{en:"Password",sd:"پاسورڊ"},
"لاگ اِن کریں":{en:"Log In",sd:"لاگ اِن ڪريو"},
"نیا اکاؤنٹ بنائیں":{en:"Create New Account",sd:"نئون اڪائونٽ ٺاهيو"},
"مصنوعات":{en:"Products",sd:"پراڊڪٽس"},
"ویب سائٹ وزٹرز":{en:"Website Visitors",sd:"ويب سائيٽ وزيٽرز"},
"اسٹور اعدادوشمار":{en:"Store Statistics",sd:"اسٽور جا انگ اکر"},
"گاہکوں کو SMS":{en:"Customer SMS",sd:"گراهڪن کي SMS"},
"سیٹنگز":{en:"Settings",sd:"سيٽنگون"},
"آرڈرز":{en:"Orders",sd:"آرڊرز"},
"نوٹیفکیشن":{en:"Notifications",sd:"نوٽيفڪيشن"},
"فیڈبیک":{en:"Feedback",sd:"راءِ"},
"ایڈمن ٹیم":{en:"Admin Team",sd:"ايڊمن ٽيم"},
"ای میل سبسکرائبرز":{en:"Email Subscribers",sd:"اي ميل سبسڪرائبرز"},
"نئی پروڈکٹ شامل کریں":{en:"Add New Product",sd:"نئون پراڊڪٽ شامل ڪريو"},
"پروڈکٹ کا نام":{en:"Product Name",sd:"پراڊڪٽ جو نالو"},
"قیمت (روپے)":{en:"Price (PKR)",sd:"قيمت (روپيا)"},
"دستیاب تعداد":{en:"Available Quantity",sd:"موجود مقدار"},
"مختصر تعارف":{en:"Short Description",sd:"مختصر تعارف"},
"مکمل پروڈکٹ تفصیل":{en:"Full Product Description",sd:"پراڊڪٽ جو مڪمل تفصيل"},
"تصاویر تبدیل کریں":{en:"Change Images",sd:"تصويرون تبديل ڪريو"},
"تمام تبدیلیاں محفوظ کریں":{en:"Save All Changes",sd:"سڀ تبديليون محفوظ ڪريو"},
"موجودہ مصنوعات":{en:"Current Products",sd:"موجوده پراڊڪٽس"},
"سیٹنگز محفوظ کریں":{en:"Save Settings",sd:"سيٽنگون محفوظ ڪريو"},
"نیا شہر / علاقہ شامل کریں":{en:"Add New City / Area",sd:"نئون شهر / علائقو شامل ڪريو"},
"اکاؤنٹ شامل کریں":{en:"Add Account",sd:"اڪائونٽ شامل ڪريو"},
"سب منتخب کریں":{en:"Select All",sd:"سڀ چونڊيو"},
"سب ہٹائیں":{en:"Clear Selection",sd:"چونڊ ختم ڪريو"},
"فہرست تازہ کریں":{en:"Refresh List",sd:"فهرست ريفريش ڪريو"},
"پیغام لکھیں":{en:"Write Message",sd:"پيغام لکو"},
"منتخب گاہک کو SMS کھولیں":{en:"Open SMS for Selected Customers",sd:"چونڊيل گراهڪن لاءِ SMS کوليو"},
"منتخب گاہک کو WhatsApp پیغام کھولیں":{en:"Open WhatsApp Message for Selected Customers",sd:"چونڊيل گراهڪن لاءِ واٽس ايپ پيغام کوليو"},
"CSV فائل ڈاؤن لوڈ کریں":{en:"Download CSV File",sd:"CSV فائل ڊائون لوڊ ڪريو"},
"منتخب ای میلز کو Gmail میں تیار کریں (اگلے 25)":{en:"Prepare Selected Emails in Gmail (Next 25)",sd:"چونڊيل اي ميلون Gmail ۾ تيار ڪريو (اڳيون 25)"},
"منتخب کلیکشن":{"en":"Featured Collection","sd":"چونڊيل ڪليڪشن"},
"خاص آپ کے لیے":{"en":"Just for You","sd":"خاص توهان لاءِ"},
"نئی کلیکشن":{"en":"New Collection","sd":"نئين ڪليڪشن"},
"ریٹنگ":{"en":"Rating","sd":"ريٽنگ"},
"★★★★★ بہت اچھا":{"en":"★★★★★ Excellent","sd":"★★★★★ تمام سٺو"},
"★★★★ اچھا":{"en":"★★★★ Good","sd":"★★★★ سٺو"},
"★★★ مناسب":{"en":"★★★ Fair","sd":"★★★ مناسب"},
"★★ کمزور":{"en":"★★ Poor","sd":"★★ ڪمزور"},
"★ بہت خراب":{"en":"★ Very Poor","sd":"★ تمام خراب"},
"سوٹ / کلیکشن کی مکمل ترمیم":{"en":"Edit Suit / Collection Details","sd":"سوٽ / ڪليڪشن جي مڪمل ترميم"},
"کلیکشن / قسم":{"en":"Collection / Category","sd":"ڪليڪشن / قسم"},
"شنیل (Chenille)":{"en":"Chenille","sd":"شينل"},
"بانا ڈورا (Bana Dora)":{"en":"Bana Dora","sd":"بانا ڊورا"},
"فیبرک / کپڑے کی کوالٹی":{"en":"Fabric / Material Quality","sd":"فيبرڪ / ڪپڙي جو معيار"},
"کڑھائی / کام کی تفصیل":{"en":"Embroidery / Work Details","sd":"ڪڙهائي / ڪم جو تفصيل"},
"سوٹ میں شامل چیزیں":{"en":"Items Included in the Suit","sd":"سوٽ ۾ شامل شيون"},
"موسم / استعمال":{"en":"Season / Usage","sd":"موسم / استعمال"},
"نمایاں خصوصیات (ہر لائن میں ایک)":{"en":"Key Features (one per line)","sd":"خاص خوبيون (هر سٽ ۾ هڪ)"},
"تصاویر تبدیل کریں (زیادہ سے زیادہ 3)":{"en":"Change Images (up to 3)","sd":"تصويرون تبديل ڪريو (وڌ ۾ وڌ 3)"},
"نئی تصاویر منتخب کرنے پر پرانی تصاویر کی جگہ یہ لگیں گی۔ کچھ منتخب نہ کریں تو پرانی تصاویر برقرار رہیں گی۔":{"en":"Newly selected images will replace the old ones. Leave empty to keep existing images.","sd":"نئين چونڊيل تصويرون پراڻين جي جاءِ وٺنديون. خالي ڇڏڻ سان پراڻيون تصويرون برقرار رهنديون."},
"سوٹ کی مکمل تفصیل":{"en":"Full Suit Details","sd":"سوٽ جو مڪمل تفصيل"},
"ادائیگی کی رسید / اسکرین شاٹ اپلوڈ کریں":{"en":"Upload Payment Receipt / Screenshot","sd":"ادائيگي جي رسيد / اسڪرين شاٽ اپلوڊ ڪريو"},
"صرف JPG، PNG یا WEBP تصویر، زیادہ سے زیادہ 5 MB":{"en":"JPG, PNG or WEBP image only, up to 5 MB","sd":"صرف JPG، PNG يا WEBP تصوير، وڌ ۾ وڌ 5 MB"},
"آرڈر محفوظ ہونے کے بعد آپ کو تصدیق دکھائی جائے گی۔":{"en":"You will see a confirmation after your order is saved.","sd":"آرڊر محفوظ ٿيڻ کان پوءِ توهان کي تصديق ڏيکاري ويندي."},
"صرف اسٹور کے مجاز ایڈمن کا ای میل اور پاس ورڈ استعمال کریں۔":{"en":"Only authorized store administrators should use their email and password here.","sd":"هتي صرف اسٽور جا اجازت يافته ايڊمن پنهنجو اي ميل ۽ پاسورڊ استعمال ڪن."},
"اکاؤنٹ موجود ہے مگر ابھی ایڈمن اجازت نہیں ملی۔":{"en":"The account exists but admin access has not yet been granted.","sd":"اڪائونٽ موجود آهي پر اڃا ايڊمن جي اجازت ناهي ملي."},
"ایڈمن اجازت کی درخواست بھیجیں":{"en":"Request Admin Access","sd":"ايڊمن جي اجازت لاءِ درخواست موڪليو"},
"اسٹور کے مجموعی اعدادوشمار":{"en":"Store Overview","sd":"اسٽور جا مجموعي انگ اکر"},
"یہ معلومات صرف ایڈمن پینل میں نظر آئیں گی۔":{"en":"This information is visible only in the Admin Panel.","sd":"هي معلومات صرف ايڊمن پينل ۾ نظر ايندي."},
"مکمل آرڈرز":{"en":"Total Orders","sd":"ڪل آرڊر"},
"منفرد گاہک":{"en":"Unique Customers","sd":"الڳ گراهڪ"},
"فروخت ہونے والے سوٹ":{"en":"Suits Sold","sd":"وڪرو ٿيل سوٽ"},
"گاہکوں کے تاثرات":{"en":"Customer Reviews","sd":"گراهڪن جا رايا"},
"اعدادوشمار تازہ کریں":{"en":"Refresh Statistics","sd":"انگ اکر ريفريش ڪريو"},
"ویب سائٹ وزٹرز کی رپورٹ":{"en":"Website Visitor Report","sd":"ويب سائيٽ وزيٽرز جي رپورٽ"},
"یہ اعداد و شمار گمنام وزٹس پر مشتمل ہیں؛ کسی وزٹر کا نام یا فون نمبر جمع نہیں ہوتا۔":{"en":"These are anonymous visit statistics. Visitor names and phone numbers are not collected.","sd":"اهي گمنام وزٽن جا انگ اکر آهن؛ ڪنهن وزيٽر جو نالو يا فون نمبر گڏ نٿو ڪيو وڃي."},
"کل وزٹس":{"en":"Total Visits","sd":"ڪل وزٽ"},
"منفرد براؤزرز":{"en":"Unique Browsers","sd":"الڳ برائوزر"},
"آج کے وزٹس":{"en":"Today's Visits","sd":"اڄ جا وزٽ"},
"گزشتہ 7 دن":{"en":"Last 7 Days","sd":"گذريل 7 ڏينهن"},
"گزشتہ 30 دن":{"en":"Last 30 Days","sd":"گذريل 30 ڏينهن"},
"رپورٹ تازہ کریں":{"en":"Refresh Report","sd":"رپورٽ ريفريش ڪريو"},
"سوٹ / فیبرک کی تصویر":{"en":"Suit / Fabric Image","sd":"سوٽ / فيبرڪ جي تصوير"},
"ایک سوٹ کی زیادہ سے زیادہ 3 تصاویر منتخب کریں۔ پہلی تصویر فرنٹ پر نظر آئے گی۔":{"en":"Select up to 3 images per suit. The first image will appear as the front image.","sd":"هڪ سوٽ جون وڌ ۾ وڌ 3 تصويرون چونڊيو. پهرين تصوير سامهون نظر ايندي."},
"تصویر کے ساتھ پروڈکٹ شامل کریں":{"en":"Add Product with Image","sd":"تصوير سان پراڊڪٽ شامل ڪريو"},
"سوٹ نمبر یا نام سے تلاش کریں":{"en":"Search by Suit Number or Name","sd":"سوٽ نمبر يا نالي سان ڳوليو"},
"واٹس ایپ نمبر 1 — بنیادی آرڈر نمبر":{"en":"WhatsApp Number 1 — Primary Order Number","sd":"واٽس ايپ نمبر 1 — بنيادي آرڊر نمبر"},
"ویب سائٹ پر نمبر 1 دکھائیں":{"en":"Show Number 1 on Website","sd":"ويب سائيٽ تي نمبر 1 ڏيکاريو"},
"واٹس ایپ نمبر 2 — متبادل":{"en":"WhatsApp Number 2 — Alternate","sd":"واٽس ايپ نمبر 2 — متبادل"},
"ویب سائٹ پر نمبر 2 دکھائیں":{"en":"Show Number 2 on Website","sd":"ويب سائيٽ تي نمبر 2 ڏيکاريو"},
"واٹس ایپ نمبر 3 — متبادل":{"en":"WhatsApp Number 3 — Alternate","sd":"واٽس ايپ نمبر 3 — متبادل"},
"ویب سائٹ پر نمبر 3 دکھائیں":{"en":"Show Number 3 on Website","sd":"ويب سائيٽ تي نمبر 3 ڏيکاريو"},
"گاہک کے آرڈر کا واٹس ایپ کس نمبر پر آئے؟":{"en":"Which WhatsApp number should receive customer orders?","sd":"گراهڪن جا آرڊر ڪهڙي واٽس ايپ نمبر تي اچن؟"},
"نمبر 1":{"en":"Number 1","sd":"نمبر 1"},
"نمبر 2":{"en":"Number 2","sd":"نمبر 2"},
"نمبر 3":{"en":"Number 3","sd":"نمبر 3"},
"یہ انتخاب صرف ایڈمن کرے گا۔ گاہک کو نمبر منتخب کرنے کا اختیار نہیں ہوگا۔":{"en":"Only the admin can choose this. Customers cannot select the number.","sd":"هي چونڊ صرف ايڊمن ڪندو. گراهڪ کي نمبر چونڊڻ جو اختيار نه هوندو."},
"اوپر چلنے والا پیغام / ڈیلیوری علاقہ":{"en":"Top Announcement / Delivery Area","sd":"مٿي هلندڙ پيغام / ڊيليوري علائقو"},
"شہر اور ڈیلیوری چارجز":{"en":"Cities and Delivery Charges","sd":"شهر ۽ ڊيليوري چارجز"},
"ہر شہر کا نام اور ڈیلیوری فیس درج کریں۔ غیر فعال شہر گاہک کو نظر نہیں آئے گا۔":{"en":"Enter each city and its delivery fee. Inactive cities will not be shown to customers.","sd":"هر شهر جو نالو ۽ ڊيليوري فيس لکو. غير فعال شهر گراهڪ کي نظر نه ايندو."},
"+ نیا شہر / علاقہ شامل کریں":{"en":"+ Add City / Area","sd":"+ نئون شهر / علائقو شامل ڪريو"},
"ویب سائٹ پر واٹس ایپ اور رابطہ نمبر دکھائیں":{"en":"Show WhatsApp and Contact Numbers on Website","sd":"ويب سائيٽ تي واٽس ايپ ۽ رابطو نمبر ڏيکاريو"},
"آن لائن ادائیگی اکاؤنٹس":{"en":"Online Payment Accounts","sd":"آن لائن ادائيگي اڪائونٽس"},
"یہاں اپنا ایزی پیسہ، جاز کیش یا بینک اکاؤنٹ شامل کریں۔ گاہک کو یہی تفصیلات چیک آؤٹ پر دکھائی جائیں گی۔":{"en":"Add your Easypaisa, JazzCash or bank account here. Customers will see these details at checkout.","sd":"هتي پنهنجو ايزي پيسا، جاز ڪيش يا بئنڪ اڪائونٽ شامل ڪريو. گراهڪن کي اهي تفصيل چيڪ آئوٽ تي نظر ايندا."},
"اکاؤنٹ شامل کرنے کے بعد نیچے \"سیٹنگز محفوظ کریں\" لازمی دبائیں۔":{"en":"After adding an account, make sure to press \"Save Settings\" below.","sd":"اڪائونٽ شامل ڪرڻ کان پوءِ هيٺ \"سيٽنگون محفوظ ڪريو\" ضرور دٻايو."},
"+ نیا اکاؤنٹ شامل کریں":{"en":"+ Add New Account","sd":"+ نئون اڪائونٽ شامل ڪريو"},
"ایڈمن لاگ اِن محفوظ Supabase اکاؤنٹ سے ہوگا۔ پاس ورڈ اکاؤنٹ کی Auth Settings سے تبدیل ہوگا۔":{"en":"Admin login uses the secured Supabase account. Change the password in the account's Auth Settings.","sd":"ايڊمن لاگ اِن محفوظ Supabase اڪائونٽ ذريعي ٿيندو. پاسورڊ اڪائونٽ جي Auth Settings مان تبديل ٿيندو."},
"گاہک کا آرڈر پہلے نمبر پر بھیجا جائے گا؛ باقی دو متبادل رابطے ہیں۔":{"en":"Customer orders will go to the first number; the other two are alternate contacts.","sd":"گراهڪ جو آرڊر پهرين نمبر تي موڪليو ويندو؛ باقي ٻه متبادل رابطا آهن."},
"ایڈمن نوٹیفکیشن":{"en":"Admin Notifications","sd":"ايڊمن نوٽيفڪيشن"},
"نئے آرڈرز اور نئی کلیکشن کی اطلاعات یہاں محفوظ رہیں گی۔":{"en":"Alerts for new orders and new collections will appear here.","sd":"نون آرڊرن ۽ نئين ڪليڪشن جون اطلاعون هتي محفوظ رهنديون."},
"نوٹیفکیشن اجازت چیک / آن کریں":{"en":"Check / Enable Notification Permission","sd":"نوٽيفڪيشن جي اجازت چيڪ / آن ڪريو"},
"سب کو پڑھا ہوا کریں":{"en":"Mark All as Read","sd":"سڀ پڙهيل نشان لڳايو"},
"اجازت کی حالت چیک کرنے کے لیے اوپر والا بٹن دبائیں۔":{"en":"Press the button above to check notification permission.","sd":"اجازت جي حالت چيڪ ڪرڻ لاءِ مٿي وارو بٽڻ دٻايو."},
"نئی کلیکشن کا SMS":{"en":"New Collection SMS","sd":"نئين ڪليڪشن جو SMS"},
"گاہکوں کی فہرست تازہ کریں":{"en":"Refresh Customer List","sd":"گراهڪن جي فهرست ريفريش ڪريو"},
"فہرست لوڈ نہیں ہوئی۔":{"en":"The list could not be loaded.","sd":"فهرست لوڊ نه ٿي."},
"SMS پیغام":{"en":"SMS Message","sd":"SMS پيغام"},
"ویب سائٹ نوٹیفکیشن":{"en":"Website Notifications","sd":"ويب سائيٽ نوٽيفڪيشن"},
"منتخب کلیکشن کی Push اطلاع بھیجیں":{"en":"Send Push Alert for Selected Collection","sd":"چونڊيل ڪليڪشن جي Push اطلاع موڪليو"},
"کسٹمر فیڈبیک، تجاویز اور شکایات":{"en":"Customer Feedback, Suggestions & Complaints","sd":"گراهڪن جون رايا، صلاحون ۽ شڪايتون"},
"تمام آرڈرز":{"en":"All Orders","sd":"سڀ آرڊر"},
"نئے آرڈرز":{"en":"New Orders","sd":"نوان آرڊر"},
"زیرِ تکمیل":{"en":"In Progress","sd":"ڪم جاري"},
"ڈیلیور شدہ":{"en":"Delivered","sd":"پهچائي ڏنل"},
"نئے ایڈمن کی ای میل":{"en":"New Admin Email","sd":"نئين ايڊمن جي اي ميل"},
"ایڈمن شامل کریں":{"en":"Add Admin","sd":"ايڊمن شامل ڪريو"},
"موجودہ ایڈمنز":{"en":"Current Admins","sd":"موجوده ايڊمن"},
"اجازت کی درخواستیں":{"en":"Access Requests","sd":"اجازت جون درخواستون"},
"تمام ای میلز منتخب کریں":{"en":"Select All Emails","sd":"سڀ اي ميلون چونڊيو"},
"ای میل کا عنوان":{"en":"Email Subject","sd":"اي ميل جو عنوان"},
"ای میل پیغام":{"en":"Email Message","sd":"اي ميل پيغام"}
};

/* Expanded whole-store interface translations: checkout, product details, customer help and admin UI. */
Object.assign(STORE_NODE_TRANSLATIONS,{
"🧵 پروڈکٹ کی تفصیل":{en:"🧵 Product Details",sd:"🧵 پروڊڪٽ جي تفصيل"},
"🧶 فیبرک / کوالٹی":{en:"🧶 Fabric / Quality",sd:"🧶 فيبرڪ / معيار"},
"✨ کام / کڑھائی":{en:"✨ Work / Embroidery",sd:"✨ ڪم / ڪڙهائي"},
"🎀 سوٹ میں شامل":{en:"🎀 Included in the Suit",sd:"🎀 سوٽ ۾ شامل"},
"🌙 موسم / استعمال":{en:"🌙 Season / Usage",sd:"🌙 موسم / استعمال"},
"خوبصورت اور نفیس فنشنگ":{en:"Beautiful and elegant finishing",sd:"خوبصورت ۽ نفيس فنشنگ"},
"ہر موقع کے لیے":{en:"For Every Occasion",sd:"هر موقعي لاءِ"},
"تفصیل دستیاب نہیں":{en:"Details not available",sd:"تفصيل موجود ناهي"},
"موسم / استعمال":{en:"Season / Usage",sd:"موسم / استعمال"},
"سوٹ نمبر:":{en:"Suit No.:",sd:"سوٽ نمبر:"},
"سوٹ کی تصویر ": {en:"Suit image ",sd:"سوٽ جي تصوير "},

"سوٹ / کلیکشن کی مکمل ترمیم":{en:"Edit Suit / Collection",sd:"سوٽ / ڪليڪشن ۾ مڪمل تبديلي"},
"پروڈکٹ کا نام":{en:"Product Name",sd:"پروڊڪٽ جو نالو"},
"قیمت (روپے)":{en:"Price (PKR)",sd:"قيمت (رپيا)"},
"دستیاب تعداد":{en:"Available Quantity",sd:"موجود تعداد"},
"کلیکشن / قسم":{en:"Collection / Category",sd:"ڪليڪشن / قسم"},
"مختصر تعارف":{en:"Short Description",sd:"مختصر تعارف"},
"مکمل پروڈکٹ تفصیل":{en:"Full Product Details",sd:"پروڊڪٽ جي مڪمل تفصيل"},
"فیبرک / کپڑے کی کوالٹی":{en:"Fabric / Material Quality",sd:"ڪپڙي جو معيار"},
"کڑھائی / کام کی تفصیل":{en:"Embroidery / Work Details",sd:"ڀرت / ڪم جي تفصيل"},
"سوٹ میں شامل چیزیں":{en:"Items Included",sd:"سوٽ ۾ شامل شيون"},
"موسم / استعمال":{en:"Season / Use",sd:"موسم / استعمال"},
"نمایاں خصوصیات (ہر لائن میں ایک)":{en:"Key Features (one per line)",sd:"خاص خوبيون (هر قطار ۾ هڪ)"},
"تصاویر تبدیل کریں (زیادہ سے زیادہ 3)":{en:"Change Images (up to 3)",sd:"تصويرون تبديل ڪريو (وڌ ۾ وڌ 3)"},
"تمام تبدیلیاں محفوظ کریں":{en:"Save All Changes",sd:"سڀ تبديليون محفوظ ڪريو"},
"سوٹ کی مکمل تفصیل":{en:"Full Suit Details",sd:"سوٽ جي مڪمل تفصيل"},
"آپ کا شاپنگ کارٹ":{en:"Your Shopping Cart",sd:"توهان جو شاپنگ ڪارٽ"},
"سب ٹوٹل":{en:"Subtotal",sd:"ڪل جزوي رقم"},
"ڈیلیوری چارج":{en:"Delivery Charge",sd:"ڊيليوري چارج"},
"کل رقم":{en:"Total Amount",sd:"ڪل رقم"},
"آپ کا نام":{en:"Your Name",sd:"توهان جو نالو"},
"موبائل نمبر":{en:"Mobile Number",sd:"موبائل نمبر"},
"شہر / ڈیلیوری کا علاقہ":{en:"City / Delivery Area",sd:"شهر / ڊيليوري جو علائقو"},
"مکمل پتہ":{en:"Full Address",sd:"مڪمل پتو"},
"ادائیگی کا طریقہ":{en:"Payment Method",sd:"ادائيگي جو طريقو"},
"کیش آن ڈیلیوری":{en:"Cash on Delivery",sd:"ڪيش آن ڊيليوري"},
"آن لائن ادائیگی":{en:"Online Payment",sd:"آن لائن ادائيگي"},
"اکاؤنٹ منتخب کریں":{en:"Select Account",sd:"اڪائونٽ چونڊيو"},
"ٹرانزیکشن ریفرنس":{en:"Transaction Reference",sd:"ٽرانزيڪشن حوالو"},
"ادائیگی کی رسید / اسکرین شاٹ اپلوڈ کریں":{en:"Upload Payment Receipt / Screenshot",sd:"ادائيگي جي رسيد / اسڪرين شاٽ اپلوڊ ڪريو"},
"آرڈر کنفرم کریں":{en:"Confirm Order",sd:"آرڊر جي تصديق ڪريو"},
"آرڈر محفوظ ہونے کے بعد آپ کو تصدیق دکھائی جائے گی۔":{en:"You will see a confirmation after your order is saved.",sd:"آرڊر محفوظ ٿيڻ کان پوءِ توهان کي تصديق ڏيکاري ويندي."},
"اسٹور ایڈمن پینل":{en:"Store Admin Panel",sd:"اسٽور ايڊمن پينل"},
"صرف اسٹور کے مجاز ایڈمن کا ای میل اور پاس ورڈ استعمال کریں۔":{en:"Only authorized store admins should use their email and password.",sd:"صرف اسٽور جا اجازت يافته ايڊمن پنهنجو اي ميل ۽ پاسورڊ استعمال ڪن."},
"ایڈمن ای میل":{en:"Admin Email",sd:"ايڊمن اي ميل"},
"پاس ورڈ":{en:"Password",sd:"پاسورڊ"},
"لاگ اِن کریں":{en:"Log In",sd:"لاگ اِن ڪريو"},
"نیا اکاؤنٹ بنائیں":{en:"Create New Account",sd:"نئون اڪائونٽ ٺاهيو"},
"ایڈمن اجازت کی درخواست بھیجیں":{en:"Request Admin Access",sd:"ايڊمن اجازت جي درخواست موڪليو"},
"مصنوعات":{en:"Products",sd:"پروڊڪٽس"},
"ویب سائٹ وزٹرز":{en:"Website Visitors",sd:"ويب سائيٽ جا وزيٽر"},
"اسٹور اعدادوشمار":{en:"Store Statistics",sd:"اسٽور جا انگ اکر"},
"گاہکوں کو SMS":{en:"SMS Customers",sd:"گراهڪن کي ايس ايم ايس"},
"سیٹنگز":{en:"Settings",sd:"سيٽنگون"},
"آرڈرز":{en:"Orders",sd:"آرڊر"},
"نوٹیفکیشن":{en:"Notifications",sd:"نوٽيفڪيشن"},
"فیڈبیک":{en:"Feedback",sd:"راءِ"},
"ایڈمن ٹیم":{en:"Admin Team",sd:"ايڊمن ٽيم"},
"ای میل سبسکرائبرز":{en:"Email Subscribers",sd:"اي ميل سبسڪرائبرز"},
"نئی پروڈکٹ شامل کریں":{en:"Add New Product",sd:"نئون پروڊڪٽ شامل ڪريو"},
"سوٹ / فیبرک کی تصویر":{en:"Suit / Fabric Image",sd:"سوٽ / ڪپڙي جي تصوير"},
"ایک سوٹ کی زیادہ سے زیادہ 3 تصاویر منتخب کریں۔ پہلی تصویر فرنٹ پر نظر آئے گی۔":{en:"Select up to 3 images for one suit. The first image will appear on the storefront.",sd:"هڪ سوٽ لاءِ وڌ ۾ وڌ 3 تصويرون چونڊيو. پهرين تصوير اسٽور تي نظر ايندي."},
"تصویر کے ساتھ پروڈکٹ شامل کریں":{en:"Add Product with Image",sd:"تصوير سان پروڊڪٽ شامل ڪريو"},
"موجودہ مصنوعات":{en:"Current Products",sd:"موجوده پروڊڪٽس"},
"سوٹ نمبر یا نام سے تلاش کریں":{en:"Search by Suit Number or Name",sd:"سوٽ نمبر يا نالي سان ڳوليو"},
"شہر اور ڈیلیوری چارجز":{en:"Cities and Delivery Charges",sd:"شهر ۽ ڊيليوري چارجز"},
"ہر شہر کا نام اور ڈیلیوری فیس درج کریں۔ غیر فعال شہر گاہک کو نظر نہیں آئے گا۔":{en:"Enter each city and its delivery fee. Inactive cities will not be shown to customers.",sd:"هر شهر جو نالو ۽ ڊيليوري فيس لکو. غير فعال شهر گراهڪ کي نظر نه ايندو."},
"نیا شہر / علاقہ شامل کریں":{en:"Add New City / Area",sd:"نئون شهر / علائقو شامل ڪريو"},
"واٹس ایپ نمبر 1 — بنیادی آرڈر نمبر":{en:"WhatsApp Number 1 — Primary Order Number",sd:"واٽس ايپ نمبر 1 — بنيادي آرڊر نمبر"},
"واٹس ایپ نمبر 2 — متبادل":{en:"WhatsApp Number 2 — Alternate",sd:"واٽس ايپ نمبر 2 — متبادل"},
"واٹس ایپ نمبر 3 — متبادل":{en:"WhatsApp Number 3 — Alternate",sd:"واٽس ايپ نمبر 3 — متبادل"},
"گاہک کے آرڈر کا واٹس ایپ کس نمبر پر آئے؟":{en:"Which WhatsApp number should receive customer orders?",sd:"گراهڪن جا آرڊر ڪهڙي واٽس ايپ نمبر تي اچن؟"},
"اوپر چلنے والا پیغام / ڈیلیوری علاقہ":{en:"Top Notice / Delivery Area",sd:"مٿيون پيغام / ڊيليوري علائقو"},
"ویب سائٹ پر واٹس ایپ اور رابطہ نمبر دکھائیں":{en:"Show WhatsApp and Contact Numbers on Website",sd:"ويب سائيٽ تي واٽس ايپ ۽ رابطو نمبر ڏيکاريو"},
"آن لائن ادائیگی اکاؤنٹس":{en:"Online Payment Accounts",sd:"آن لائن ادائيگي جا اڪائونٽ"},
"اسٹور کے مجموعی اعدادوشمار":{en:"Store Overview",sd:"اسٽور جا مجموعي انگ اکر"},
"یہ معلومات صرف ایڈمن پینل میں نظر آئیں گی۔":{en:"This information is visible only in the Admin Panel.",sd:"هي معلومات صرف ايڊمن پينل ۾ نظر ايندي."},
"مکمل آرڈرز":{en:"Completed Orders",sd:"مڪمل ٿيل آرڊر"},
"منفرد گاہک":{en:"Unique Customers",sd:"الڳ گراهڪ"},
"فروخت ہونے والے سوٹ":{en:"Suits Sold",sd:"وڪرو ٿيل سوٽ"},
"گاہکوں کے تاثرات":{en:"Customer Feedback",sd:"گراهڪن جون رايا"},
"اعدادوشمار تازہ کریں":{en:"Refresh Statistics",sd:"انگ اکر تازا ڪريو"},
"ویب سائٹ وزٹرز کی رپورٹ":{en:"Website Visitors Report",sd:"ويب سائيٽ وزيٽرز جي رپورٽ"},
"کل وزٹس":{en:"Total Visits",sd:"ڪل وزٽ"},
"منفرد براؤزرز":{en:"Unique Browsers",sd:"الڳ برائوزر"},
"آج کے وزٹس":{en:"Today's Visits",sd:"اڄ جا وزٽ"},
"گزشتہ 7 دن":{en:"Last 7 Days",sd:"گذريل 7 ڏينهن"},
"گزشتہ 30 دن":{en:"Last 30 Days",sd:"گذريل 30 ڏينهن"},
"رپورٹ تازہ کریں":{en:"Refresh Report",sd:"رپورٽ تازو ڪريو"},
"آرڈر نمبر (اگر موجود ہو)":{en:"Order Number (if available)",sd:"آرڊر نمبر (جيڪڏهن موجود هجي)"},
"موضوع":{en:"Subject",sd:"موضوع"},
"اپنی بات تفصیل سے لکھیں":{en:"Describe Your Message",sd:"پنهنجي ڳالهه تفصيل سان لکو"},
"فیڈبیک جمع کریں":{en:"Submit Feedback",sd:"راءِ جمع ڪريو"},
"واٹس ایپ ہیلپ سینٹر":{en:"WhatsApp Help Centre",sd:"واٽس ايپ مدد مرڪز"},
"بند کریں":{en:"Close",sd:"بند ڪريو"},
"مقدار منتخب کریں":{en:"Select Quantity",sd:"مقدار چونڊيو"},
"کارٹ میں شامل کریں":{en:"Add to Cart",sd:"ڪارٽ ۾ شامل ڪريو"},
"ابھی آرڈر کریں":{en:"Order Now",sd:"هاڻي آرڊر ڪريو"},
"پروڈکٹ کی تفصیل":{en:"Product Details",sd:"پروڊڪٽ جي تفصيل"},
"آپ کو کیوں پسند آئے گا":{en:"Why You'll Love It",sd:"توهان کي ڇو پسند ايندو"},
"💖 آپ کو کیوں پسند آئے گا":{en:"💖 Why You'll Love It",sd:"💖 توهان کي ڇو پسند ايندو"},
"محدود اسٹاک ہے":{en:"Limited Stock",sd:"محدود اسٽاڪ آهي"},
"دستیاب اسٹاک":{en:"Available Stock",sd:"موجود اسٽاڪ"},
"خریداری جاری رکھیں":{en:"Continue Shopping",sd:"خريداري جاري رکو"},
"تمام کلیکشن":{en:"All Collections",sd:"سڀ ڪليڪشن"},
"لان کاٹن":{en:"Lawn Cotton",sd:"لان ڪاٽن"},
"کاٹن":{en:"Cotton",sd:"ڪاٽن"},
"سوٹ نمبر":{en:"Suit No.",sd:"سوٽ نمبر"},
"تفصیل دستیاب نہیں":{en:"No details available",sd:"تفصيل موجود ناهي"},
"مزید تفصیل جلد شامل ہوگی":{en:"More details coming soon",sd:"وڌيڪ تفصيل جلد شامل ٿيندي"},
"ہر موقع کے لیے":{en:"For Every Occasion",sd:"هر موقعي لاءِ"}
});


Object.assign(STORE_NODE_TRANSLATIONS,{
"🌸 نئی کلیکشن کی خبر سب سے پہلے پائیں":{en:"Be the first to hear about our new collection",sd:"🌸 نئين ڪليڪشن جي خبر سڀ کان پهرين حاصل ڪريو"},
"لباسِ راحت کی نئی کلیکشن، خوبصورت ڈیزائن اور خصوصی اپ ڈیٹس اپنے ای میل پر حاصل کریں۔ اللہ تعالیٰ آپ کے رزق اور گھر میں برکت عطا فرمائے۔ آمین۔":{en:"Receive LIBAAS E RAAHAT's new collections, beautiful designs and special updates by email. May Allah bless your livelihood and home. Ameen.",sd:"لباسِ راحت جي نئين ڪليڪشن، خوبصورت ڊيزائن ۽ خاص اپڊيٽس اي ميل تي حاصل ڪريو. الله تعاليٰ توهان جي رزق ۽ گهر ۾ برڪت عطا فرمائي. آمين."},
"یہ خانہ خالی چھوڑیں":{en:"Leave this field empty",sd:"هي خانو خالي ڇڏيو"},
"میں لباسِ راحت کی نئی کلیکشن اور اپ ڈیٹس ای میل کے ذریعے حاصل کرنے کی اجازت دیتا/دیتی ہوں۔":{en:"I agree to receive LIBAAS E RAAHAT's new collection and updates by email.",sd:"مان لباسِ راحت جي نئين ڪليڪشن ۽ اپڊيٽس اي ميل ذريعي حاصل ڪرڻ جي اجازت ڏيان ٿو/ٿي."},
"سبسکرائب کریں ✦":{en:"Subscribe ✦",sd:"سبسڪرائب ڪريو ✦"},
"🔔 نئی کلیکشن کی اطلاع آن کریں":{en:"🔔 Turn on new collection notifications",sd:"🔔 نئين ڪليڪشن جون اطلاعون آن ڪريو"},
"آپ کی رائے ہمارے لیے اہم ہے۔ اپنی شکایت یا تجویز یہاں بھیجیں، یہ ایڈمن پینل میں محفوظ ہوگی۔":{en:"Your feedback matters to us. Send your complaint or suggestion here; it will be saved in the Admin Panel.",sd:"توهان جي راءِ اسان لاءِ اهم آهي. پنهنجي شڪايت يا صلاح هتي موڪليو؛ اها ايڊمن پينل ۾ محفوظ ٿيندي."},
"🔔 نوٹیفکیشن":{en:"🔔 Notifications",sd:"🔔 اطلاعون"},
"📧 ای میل سبسکرائبرز":{en:"📧 Email Subscribers",sd:"📧 اي ميل سبسڪرائبرز"},
"اکاؤنٹ شامل کرنے کے بعد نیچے \"سیٹنگز محفوظ کریں\" لازمی دبائیں۔":{en:"After adding the account, make sure to press \"Save Settings\" below.",sd:"اڪائونٽ شامل ڪرڻ کان پوءِ هيٺ \"سيٽنگون محفوظ ڪريو\" ضرور دٻايو."},
"یہ فہرست ان منفرد فون نمبروں سے بنے گی جن کے آرڈر ڈیلیور ہو چکے ہیں۔ گاہک منتخب کریں، پیغام لکھیں، پھر ہر SMS اپنے موبائل کی Messages ایپ سے بھیجیں۔":{en:"This list includes unique phone numbers of customers whose orders have been delivered. Select customers, write a message, then send each SMS from your phone's Messages app.",sd:"هي فهرست انهن منفرد فون نمبرن تي مشتمل هوندي جن جا آرڊر پهچايا ويا آهن. گراهڪ چونڊيو، پيغام لکو، پوءِ هر SMS پنهنجي موبائل جي Messages ايپ مان موڪليو."},
"السلام علیکم! لباسِ راحت میں نئی کلیکشن آ گئی ہے۔ خوبصورت ڈیزائن دیکھنے کے لیے ہماری ویب سائٹ وزٹ کریں: https://maqboolahmed241.github.io/libaas-e-rahat-store/":{en:"Assalamu Alaikum! The new LIBAAS E RAAHAT collection is here. Visit our website to explore the beautiful designs: https://maqboolahmed241.github.io/libaas-e-rahat-store/",sd:"السلام عليڪم! لباسِ راحت جي نئين ڪليڪشن اچي وئي آهي. خوبصورت ڊيزائن ڏسڻ لاءِ اسان جي ويب سائيٽ وزٽ ڪريو: https://maqboolahmed241.github.io/libaas-e-rahat-store/"},
"SMS آپ کے فون کی Messages ایپ میں کھلے گا؛ بھیجنے کے لیے وہاں Send دبانا ہوگا۔":{en:"The SMS will open in your phone's Messages app; press Send there to send it.",sd:"SMS توهان جي فون جي Messages ايپ ۾ کلي ويندو؛ موڪلڻ لاءِ اتي Send دٻايو."},
"جن گاہکوں نے ویب سائٹ نوٹیفکیشن کی اجازت دی ہے، ان سب کو نئی کلیکشن کی اطلاع بھیجیں۔":{en:"Send a new collection notification to all customers who have allowed website notifications.",sd:"جن گراهڪن ويب سائيٽ نوٽيفڪيشن جي اجازت ڏني آهي، انهن سڀني کي نئين ڪليڪشن جي اطلاع موڪليو."},
"واٹس ایپ":{en:"WhatsApp",sd:"واٽس ايپ"},
"منتخب گاہکوں کے نمبر پر تیار پیغام WhatsApp میں کھولیں۔ ہر پیغام وہاں سے دستی طور پر بھیجنا ہوگا۔ خودکار WhatsApp بھیجنے کے لیے Business API درکار ہے۔":{en:"Open the prepared message in WhatsApp for selected customers. Each message must be sent manually. Automatic WhatsApp messaging requires the Business API.",sd:"چونڊيل گراهڪن لاءِ تيار ڪيل پيغام WhatsApp ۾ کوليو. هر پيغام اتي دستي طور موڪلڻو پوندو. پاڻمرادو WhatsApp موڪلڻ لاءِ Business API گهربل آهي."},
"یہاں کسٹمر کی بھیجی ہوئی رائے اور شکایات نظر آئیں گی۔ اسٹیٹس بدل کر انہیں زیرِ غور یا حل شدہ کریں۔":{en:"Customer feedback and complaints will appear here. Change their status to mark them as under review or resolved.",sd:"گراهڪن جون موڪليل رايا ۽ شڪايتون هتي نظر اينديون. انهن جي حالت بدلائي جائزي هيٺ يا حل ٿيل نشان لڳايو."},
"سرخ = نیا آرڈر · زرد = ابھی ڈیلیور نہیں ہوا · سبز = ڈیلیور ہو چکا":{en:"Red = New order · Yellow = Not yet delivered · Green = Delivered",sd:"ڳاڙهو = نئون آرڊر · پيلو = اڃا نه پهتو · سائو = پهچي ويو"},
"صرف مرکزی مالک اس حصے کو استعمال کر سکتا ہے۔ ای میل درج کریں۔ پہلے سے تصدیق شدہ اکاؤنٹ فوراً ایڈمن بنے گا، ورنہ اسی ای میل سے اکاؤنٹ بنا کر تصدیق کرنے پر اجازت خود مل جائے گی۔":{en:"Only the main owner can use this section. Enter an email address. An already verified account becomes an admin immediately; otherwise, create and verify an account with the same email to receive access automatically.",sd:"صرف مکيه مالڪ هن حصي کي استعمال ڪري سگهي ٿو. اي ميل داخل ڪريو. اڳ ۾ تصديق ٿيل اڪائونٽ فوراً ايڊمن بڻجي ويندو؛ ٻي صورت ۾ ساڳئي اي ميل سان اڪائونٽ ٺاهي تصديق ڪرڻ تي اجازت پاڻمرادو ملي ويندي."},
"یہ وہ گاہک ہیں جنہوں نے ویب سائٹ پر ای میل اپ ڈیٹس کی رضامندی دی ہے۔":{en:"These customers have agreed to receive email updates from the website.",sd:"هي اهي گراهڪ آهن جن ويب سائيٽ تان اي ميل اپڊيٽس حاصل ڪرڻ جي رضامندي ڏني آهي."},
"فہرست دیکھنے کے لیے تازہ کریں دبائیں۔":{en:"Press Refresh to view the list.",sd:"فهرست ڏسڻ لاءِ ريفريش دٻايو."},
"0 منتخب":{en:"0 selected",sd:"0 چونڊيل"},
"🌸 نئی کلیکشن کا ای میل پیغام":{en:"🌸 New Collection Email",sd:"🌸 نئين ڪليڪشن جو اي ميل پيغام"},
"فہرست میں سے ایک یا زیادہ ای میلز منتخب کریں۔ صرف منتخب ای میلز کو بھیجا جائے گا؛ ہر گروپ میں زیادہ سے زیادہ 25 پتے BCC میں شامل ہوں گے۔":{en:"Select one or more email addresses from the list. Only selected addresses will be included; each group can contain up to 25 BCC recipients.",sd:"فهرست مان هڪ يا وڌيڪ اي ميل چونڊيو. صرف چونڊيل اي ميلن کي پيغام موڪليو ويندو؛ هر گروپ ۾ وڌ ۾ وڌ 25 پتا BCC ۾ شامل ٿيندا."},
"السلام علیکم ورحمۃ اللہ وبرکاتہ!\n\n🌸 لباسِ راحت کی نئی کلیکشن آ گئی ہے! 🌸\n\nخوبصورت رنگ، دلکش ڈیزائن اور پسندیدہ ملبوسات آپ کے منتظر ہیں۔\nاپنی پسند کی نئی کلیکشن دیکھنے اور اپنا آرڈر دینے کے لیے ابھی ہماری ویب سائٹ وزٹ کریں:\n\n🛍️ ابھی کلیکشن دیکھیں اور آرڈر کریں:\nhttps://maqboolahmed241.github.io/libaas-e-rahat-store/\n\nلباسِ راحت — آپ کے ذوق اور پسند کا خوبصورت انتخاب۔\n\nآپ کی محبت، اعتماد اور حوصلہ افزائی ہمارے لیے بہت قیمتی ہے۔ ہم دعاگو ہیں کہ اللہ تعالیٰ آپ کے گھر کو خوشیوں، محبتوں اور برکتوں سے بھر دے۔\n\nاللہ پاک آپ کے رزق میں فراخی، کاروبار میں برکت، صحت و عافیت اور زندگی میں آسانیاں عطا فرمائے۔\nآپ اور آپ کے اہلِ خانہ کو ہمیشہ خوش و خرم، سلامت اور اپنی حفظ و امان میں رکھے۔ آمین یا رب العالمین۔\n\nبہت محبت اور دعاؤں کے ساتھ،\nٹیم لباسِ راحت\nLIBAAS E RAAHAT\n\n🌷 خوش رہیں، سلامت رہیں، آباد رہیں! 🌷":{en:"Assalamu Alaikum wa Rahmatullahi wa Barakatuh!\n\n🌸 The new LIBAAS E RAAHAT collection has arrived! 🌸\n\nBeautiful colours, charming designs and favourite outfits are waiting for you. Visit our website now to explore the collection and place your order:\n\n🛍️ Explore the collection and order now:\nhttps://maqboolahmed241.github.io/libaas-e-rahat-store/\n\nLIBAAS E RAAHAT — A beautiful choice for your taste and style.\n\nYour love, trust and encouragement mean so much to us. May Allah fill your home with happiness, love and blessings.\n\nMay Allah bless your livelihood and business, grant you health and wellbeing, and make life easy for you and your family. Ameen.\n\nWith love and prayers,\nTeam LIBAAS E RAAHAT\n\n🌷 Stay happy, safe and blessed! 🌷",sd:"السلام عليڪم ورحمۃ الله وبرڪاتہ!\n\n🌸 لباسِ راحت جي نئين ڪليڪشن اچي وئي آهي! 🌸\n\nخوبصورت رنگ، دلڪش ڊيزائن ۽ پسنديده ڪپڙا توهان جا منتظر آهن. نئين ڪليڪشن ڏسڻ ۽ آرڊر ڏيڻ لاءِ هاڻي اسان جي ويب سائيٽ وزٽ ڪريو:\n\n🛍️ هاڻي ڪليڪشن ڏسو ۽ آرڊر ڪريو:\nhttps://maqboolahmed241.github.io/libaas-e-rahat-store/\n\nلباسِ راحت — توهان جي ذوق ۽ پسند جو خوبصورت انتخاب.\n\nتوهان جي محبت، اعتماد ۽ حوصلا افزائي اسان لاءِ تمام قيمتي آهي. دعا آهي ته الله تعاليٰ توهان جي گهر کي خوشين، محبت ۽ برڪتن سان ڀري ڇڏي.\n\nالله پاڪ توهان جي رزق ۽ ڪاروبار ۾ برڪت، صحت ۽ عافيت ۽ زندگي ۾ آسانيون عطا فرمائي. توهان ۽ توهان جي گهرڀاتين کي هميشه خوش ۽ سلامت رکي. آمين يا رب العالمين.\n\nتمام گهڻي محبت ۽ دعائن سان،\nٽيم لباسِ راحت\nLIBAAS E RAAHAT\n\n🌷 خوش رهو، سلامت رهو، آباد رهو! 🌷"},
"Gmail میں ہر گروپ BCC کے ذریعے تیار ہوگا۔ آپ پیغام چیک کرکے خود Send دبائیں گے؛ کوئی ای میل خودکار طور پر نہیں بھیجی جائے گی۔":{en:"Each group will be prepared in Gmail using BCC. Review the message and press Send yourself; no email is sent automatically.",sd:"هر گروپ Gmail ۾ BCC ذريعي تيار ٿيندو. پيغام چيڪ ڪري پاڻ Send دٻايو؛ ڪا به اي ميل پاڻمرادو نه موڪلي ويندي."}
});


Object.assign(STORE_NODE_TRANSLATIONS,{
"شہر منتخب کریں":{en:"Select City / Area",sd:"شهر چونڊيو"},
"فعال":{en:"Active",sd:"فعال"},
"حذف":{en:"Delete",sd:"ختم ڪريو"},
"مصنوعات لوڈ نہیں ہو سکیں۔":{en:"Products could not be loaded.",sd:"پراڊڪٽس لوڊ نه ٿي سگهيا."},
"رابطہ اور آرڈر":{en:"Contact & Orders",sd:"رابطو ۽ آرڊر"},
"واٹس ایپ نمبر ": {en:"WhatsApp number ",sd:"واٽس ايپ نمبر "},
"رابطہ نمبر فی الحال دستیاب نہیں۔":{en:"Contact number is not available at the moment.",sd:"رابطي جو نمبر هن وقت موجود ناهي."},
"لباسِ راحت — نفاست، خوبصورتی اور اعتماد":{en:"LIBAAS E RAAHAT — Elegance, beauty and confidence",sd:"لباسِ راحت — نفاست، خوبصورتي ۽ اعتماد"},
"تصویری سلائیڈ منتخب کریں":{en:"Select image slide",sd:"تصويري سلائيڊ چونڊيو"},
"تصویر":{en:"Image",sd:"تصوير"},
"سوٹ":{en:"Suit",sd:"سوٽ"},
"اسٹاک ختم":{en:"Out of stock",sd:"اسٽاڪ ختم"},
"کارٹ میں ڈالیں +":{en:"Add to Cart +",sd:"ڪارٽ ۾ شامل ڪريو +"},
"مکمل تفصیل اور خریداری دیکھیں":{en:"View Full Details & Buy",sd:"مڪمل تفصيل ۽ خريداري ڏسو"},
"تفصیل دیکھیں اور خریدیں":{en:"View Details & Buy",sd:"تفصيل ڏسو ۽ خريد ڪريو"},
"خوبصورت اور نفیس انتخاب":{en:"A beautiful and elegant choice",sd:"خوبصورت ۽ نفيس انتخاب"},
"نفاست، آرام اور خوبصورت انداز کا حسین امتزاج۔":{en:"A lovely blend of elegance, comfort and style.",sd:"نفاست، آرام ۽ خوبصورت انداز جو حسين امتزاج."},
"پروڈکٹ کی تفصیل":{en:"Product Details",sd:"پراڊڪٽ جي تفصيل"},
"فیبرک / کوالٹی":{en:"Fabric / Quality",sd:"فيبرڪ / معيار"},
"کام / کڑھائی":{en:"Work / Embroidery",sd:"ڪم / ڀرت"},
"سوٹ میں شامل":{en:"Included in the Suit",sd:"سوٽ ۾ شامل"},
"موسم / استعمال":{en:"Season / Usage",sd:"موسم / استعمال"},
"آپ کو کیوں پسند آئے گا":{en:"Why You'll Love It",sd:"توهان کي ڇو پسند ايندو"},
"آرام دہ اور نفیس انتخاب":{en:"Comfortable and elegant choice",sd:"آرامده ۽ نفيس انتخاب"},
"خوبصورت ڈیزائن اور بہترین فنشنگ":{en:"Beautiful design and excellent finishing",sd:"خوبصورت ڊيزائن ۽ بهترين فنشنگ"},
"دستیاب اسٹاک:":{en:"Available Stock:",sd:"موجود اسٽاڪ:"},
"ادائیگی":{en:"Payment",sd:"ادائيگي"},
"کیش آن ڈیلیوری دستیاب ہے۔ آن لائن ادائیگی کے لیے چیک آؤٹ پر دستیاب اکاؤنٹ منتخب کریں۔":{en:"Cash on Delivery is available. For online payment, select an available account at checkout.",sd:"ڪيش آن ڊيليوري موجود آهي. آن لائن ادائيگي لاءِ چيڪ آئوٽ تي موجود اڪائونٽ چونڊيو."},
"مقدار منتخب کریں":{en:"Select Quantity",sd:"مقدار چونڊيو"},
"کارٹ میں شامل کریں":{en:"Add to Cart",sd:"ڪارٽ ۾ شامل ڪريو"},
"ابھی آرڈر کریں":{en:"Order Now",sd:"هاڻي آرڊر ڪريو"},
"آپ کا کارٹ ابھی خالی ہے۔":{en:"Your cart is currently empty.",sd:"توهان جو ڪارٽ هن وقت خالي آهي."},
"براہ کرم پہلے کارٹ میں پروڈکٹ شامل کریں۔":{en:"Please add a product to your cart first.",sd:"مهرباني ڪري پهرين ڪارٽ ۾ پراڊڪٽ شامل ڪريو."},
"براہ کرم نام، موبائل نمبر اور مکمل پتہ درج کریں۔":{en:"Please enter your name, mobile number and full address.",sd:"مهرباني ڪري پنهنجو نالو، موبائل نمبر ۽ مڪمل پتو داخل ڪريو."},
"براہ کرم دستیاب شہروں میں سے اپنا شہر منتخب کریں۔":{en:"Please select your area from the available areas.",sd:"مهرباني ڪري موجود علائقن مان پنهنجو علائقو چونڊيو."},
"آن لائن ادائیگی کے لیے اکاؤنٹ، ٹرانزیکشن ریفرنس اور رسید کی تصویر تینوں لازمی ہیں۔":{en:"For online payment, the account, transaction reference and receipt image are all required.",sd:"آن لائن ادائيگي لاءِ اڪائونٽ، ٽرانزيڪشن ريفرنس ۽ رسيد جي تصوير ٽيئي لازمي آهن."},
"آرڈر محفوظ ہو رہا ہے…":{en:"Saving your order…",sd:"توهان جو آرڊر محفوظ ٿي رهيو آهي…"},
"براہ کرم انتظار کریں، آپ کا آرڈر محفوظ کیا جا رہا ہے۔":{en:"Please wait while your order is being saved.",sd:"مهرباني ڪري انتظار ڪريو، توهان جو آرڊر محفوظ ڪيو پيو وڃي."},
"آپ کا آرڈر موصول ہوگیا!":{en:"Your Order Has Been Received!",sd:"توهان جو آرڊر ملي ويو!"},
"محترم ": {en:"Dear ",sd:"محترم "},
" صاحب/صاحبہ، لباسِ راحت سے خریداری کرنے کا دل سے شکریہ۔ اللہ تعالیٰ آپ کے رزق اور خوشیوں میں برکت عطا فرمائے۔ آپ کا اعتماد ہمارے لیے قیمتی ہے۔":{en:", thank you sincerely for shopping with LIBAAS E RAAHAT. May Allah bless your livelihood and happiness. Your trust means a lot to us.",sd:", لباسِ راحت تان خريداري ڪرڻ لاءِ دل سان مهرباني. الله تعاليٰ توهان جي رزق ۽ خوشين ۾ برڪت عطا فرمائي. توهان جو اعتماد اسان لاءِ قيمتي آهي."},
"آپ کا آرڈر کامیابی سے موصول ہوگیا ہے۔":{en:"Your order has been received successfully.",sd:"توهان جو آرڊر ڪاميابي سان ملي ويو آهي."},
"کل رقم:":{en:"Total Amount:",sd:"ڪل رقم:"},
"ہیلپ سینٹر کا واٹس ایپ نمبر ابھی ایڈمن سیٹنگز میں شامل نہیں۔":{en:"The Help Centre WhatsApp number has not been added in Admin Settings yet.",sd:"مدد مرڪز جو واٽس ايپ نمبر اڃا ايڊمن سيٽنگز ۾ شامل ناهي."},
"براہ کرم ای میل اپ ڈیٹس کے لیے اپنی رضامندی دیں۔":{en:"Please give your consent to receive email updates.",sd:"مهرباني ڪري اي ميل اپڊيٽس حاصل ڪرڻ لاءِ رضامندي ڏيو."},
"درست ای میل ایڈریس درج کریں۔":{en:"Please enter a valid email address.",sd:"مهرباني ڪري صحيح اي ميل پتو داخل ڪريو."},
"سرور سے رابطہ نہیں ہو رہا۔ انٹرنیٹ چیک کرکے دوبارہ کوشش کریں۔":{en:"Unable to connect to the server. Check your internet and try again.",sd:"سرور سان رابطو نه ٿي رهيو آهي. انٽرنيٽ چيڪ ڪري ٻيهر ڪوشش ڪريو."},
"محفوظ ہو رہا ہے…":{en:"Saving…",sd:"محفوظ ٿي رهيو آهي…"},
"یہ ای میل پہلے ہی ہماری فہرست میں شامل ہے۔ شکریہ!":{en:"This email is already on our list. Thank you!",sd:"هي اي ميل اڳ ۾ ئي اسان جي فهرست ۾ شامل آهي. مهرباني!"},
"شکریہ! آپ کا ای میل لباسِ راحت کی فہرست میں شامل ہوگیا ہے۔":{en:"Thank you! Your email has been added to the LIBAAS E RAAHAT list.",sd:"مهرباني! توهان جي اي ميل لباسِ راحت جي فهرست ۾ شامل ٿي وئي آهي."},
"ابھی سبسکرپشن محفوظ نہیں ہو سکی۔ براہ کرم کچھ دیر بعد دوبارہ کوشش کریں۔":{en:"Your subscription could not be saved right now. Please try again later.",sd:"سبسڪرپشن هن وقت محفوظ نه ٿي سگهي. مهرباني ڪري ٿوري دير کان پوءِ ٻيهر ڪوشش ڪريو."},
"سبسکرائب کریں ✦":{en:"Subscribe ✦",sd:"سبسڪرائب ڪريو ✦"},
"فیڈبیک جمع کریں":{en:"Submit Feedback",sd:"راءِ جمع ڪريو"},
"آپ کا فیڈبیک کامیابی سے موصول ہوگیا۔ لباسِ راحت کو اپنی رائے دینے کا شکریہ!":{en:"Your feedback has been received successfully. Thank you for sharing your thoughts with LIBAAS E RAAHAT!",sd:"توهان جي راءِ ڪاميابي سان ملي وئي. لباسِ راحت سان پنهنجي راءِ ونڊڻ لاءِ مهرباني!"},
"فیڈبیک محفوظ نہیں ہو سکا: ": {en:"Feedback could not be saved: ",sd:"راءِ محفوظ نه ٿي سگهي: "},
"فیڈبیک لوڈ نہیں ہوا: ": {en:"Feedback could not be loaded: ",sd:"راءِ لوڊ نه ٿي سگهي: "},
"اکاؤنٹ نہیں بن سکا: ": {en:"Account could not be created: ",sd:"اڪائونٽ ٺهي نه سگهيو: "},
"ایڈمن لاگ اِن":{en:"Admin Login",sd:"ايڊمن لاگ اِن"},
"ایڈمن ای میل":{en:"Admin Email",sd:"ايڊمن اي ميل"},
"پاس ورڈ":{en:"Password",sd:"پاسورڊ"},
"لاگ اِن کریں":{en:"Log In",sd:"لاگ اِن ڪريو"},
"نیا اکاؤنٹ بنائیں":{en:"Create New Account",sd:"نئون اڪائونٽ ٺاهيو"},
"ویب سائٹ وزٹرز":{en:"Website Visitors",sd:"ويب سائيٽ جا وزيٽر"},
"اسٹور اعدادوشمار":{en:"Store Statistics",sd:"اسٽور جا انگ اکر"},
"گاہکوں کو SMS":{en:"SMS Customers",sd:"گراهڪن کي SMS"},
"پہلے ایڈمن لاگ اِن کریں۔":{en:"Please log in as an admin first.",sd:"مهرباني ڪري پهرين ايڊمن طور لاگ اِن ڪريو."},
"پیغام لکھیں۔":{en:"Please write a message.",sd:"مهرباني ڪري پيغام لکو."},
"کم از کم ایک گاہک منتخب کریں۔":{en:"Please select at least one customer.",sd:"مهرباني ڪري گهٽ ۾ گهٽ هڪ گراهڪ چونڊيو."},
"گاہکوں کی فہرست لوڈ ہو رہی ہے…":{en:"Loading customer list…",sd:"گراهڪن جي فهرست لوڊ ٿي رهي آهي…"},
"گاہکوں کی فہرست لوڈ نہیں ہوئی: ": {en:"Customer list could not be loaded: ",sd:"گراهڪن جي فهرست لوڊ نه ٿي سگهي: "},
"ابھی کسی ڈیلیور شدہ آرڈر کا فون نمبر موجود نہیں۔":{en:"There are no phone numbers from delivered orders yet.",sd:"اڃا تائين پهتل آرڊرن جا فون نمبر موجود ناهن."},
"کل منفرد گاہک: ": {en:"Total unique customers: ",sd:"ڪل منفرد گراهڪ: "},
"SMS پیغام لکھیں۔":{en:"Please write an SMS message.",sd:"مهرباني ڪري SMS پيغام لکو."},
"آرڈرز لوڈ نہیں ہو سکے: ": {en:"Orders could not be loaded: ",sd:"آرڊر لوڊ نه ٿي سگهيا: "},
"صرف مرکزی مالک":{en:"Main owner only",sd:"صرف مکيه مالڪ"},
"نوٹیفکیشن لوڈ نہیں ہوئے: ": {en:"Notifications could not be loaded: ",sd:"نوٽيفڪيشن لوڊ نه ٿيا: "},
"ابھی کوئی نوٹیفکیشن نہیں آیا۔":{en:"No notifications yet.",sd:"اڃا ڪو نوٽيفڪيشن نه آيو آهي."},
"پڑھا ہوا":{en:"Read",sd:"پڙهيل"},
"پڑھ لیا":{en:"Mark as Read",sd:"پڙهي ورتو"},
"ایپ انسٹال کریں":{en:"Install App",sd:"ايپ انسٽال ڪريو"},
"Chrome میں اوپر تین نقطے ⋮ دبائیں، پھر 'Install app' یا 'Add to Home screen' منتخب کریں۔":{en:"In Chrome, tap the three dots ⋮, then choose 'Install app' or 'Add to Home screen'.",sd:"Chrome ۾ مٿي ٽي نقطا ⋮ دٻايو، پوءِ 'Install app' يا 'Add to Home screen' چونڊيو."},
"موبائل نوٹیفکیشن کامیابی سے فعال ہوگیا۔":{en:"Mobile notifications have been enabled successfully.",sd:"موبائل نوٽيفڪيشن ڪاميابي سان فعال ٿي ويا."},
"اسٹور کنیکٹ نہیں ہو سکا۔ انٹرنیٹ چیک کرکے دوبارہ کھولیں۔":{en:"The store could not connect. Check your internet and reopen the page.",sd:"اسٽور سان رابطو نه ٿي سگهيو. انٽرنيٽ چيڪ ڪري صفحو ٻيهر کوليو."},
"اسٹور ڈیٹا کنیکٹ نہیں ہوا۔ انٹرنیٹ چیک کرکے صفحہ دوبارہ کھولیں۔":{en:"Store data could not connect. Check your internet and reopen the page.",sd:"اسٽور ڊيٽا سان رابطو نه ٿي سگهيو. انٽرنيٽ چيڪ ڪري صفحو ٻيهر کوليو."},
"کیش آن ڈیلیوری":{en:"Cash on Delivery",sd:"ڪيش آن ڊيليوري"},
"آن لائن ادائیگی":{en:"Online Payment",sd:"آن لائن ادائيگي"},
"لان":{en:"Lawn",sd:"لان"},
"کاٹن":{en:"Cotton",sd:"ڪاٽن"},
"کھدر":{en:"Khaddar",sd:"کدر"},
"شنیل":{en:"Chenille",sd:"شينل"},
"سوٹ نمبر:":{en:"Suit No:",sd:"سوٽ نمبر:"},
"سوٹ کی تصویر":{en:"Suit photo",sd:"سوٽ جي تصوير"},
"براہ کرم":{en:"Please",sd:"مهرباني ڪري"}
});
Object.assign(STORE_NODE_TRANSLATIONS,{
"Cotton":{ur:"کاٹن",sd:"ڪاٽن"},
"Lon":{ur:"لان",sd:"لان"},
"لون":{en:"Lawn",sd:"لان"},
"کپڑا":{en:"Fabric",sd:"ڪپڙو"},
"Velvet":{ur:"مخمل",sd:"مخمل"},
"Chenille":{ur:"شنیل",sd:"شينل"},
"Kadar":{ur:"کھدر",sd:"کدر"},
"Shirt and trouser":{ur:"شرٹ اور ٹراؤزر",sd:"شرٽ ۽ ٽرائوزر"},
"Shirt trouser and dupatta":{ur:"شرٹ، ٹراؤزر اور دوپٹہ",sd:"شرٽ، ٽرائوزر ۽ دوپٽو"},
"Shirt and trouser dupatta":{ur:"شرٹ، ٹراؤزر اور دوپٹہ",sd:"شرٽ، ٽرائوزر ۽ دوپٽو"},
"Shirt and trouser dupatta":{ur:"شرٹ، ٹراؤزر اور دوپٹہ",sd:"شرٽ، ٽرائوزر ۽ دوپٽو"},
"Cool":{ur:"سرد موسم",sd:"ٿڌي موسم"},
"Hot":{ur:"گرم موسم",sd:"گرم موسم"},
"Hot cool":{ur:"گرمی اور سردی دونوں موسم",sd:"گرمي ۽ سردي ٻنهي موسمن لاءِ"},
"Cool and hot":{ur:"گرمی اور سردی دونوں موسم",sd:"گرمي ۽ سردي ٻنهي موسمن لاءِ"},
"Colour brown length 5 mtr":{ur:"بھورا رنگ، لمبائی 5 میٹر",sd:"ناسي رنگ، ڊيگهه 5 ميٽر"},
"lon light grey colour 5 metre":{ur:"ہلکے سرمئی رنگ کا لان، 5 میٹر",sd:"هلڪي سرمائي رنگ جو لان، 5 ميٽر"},
"best quality":{ur:"بہترین معیار",sd:"بهترين معيار"},
"Premium":{ur:"پریمیم",sd:"پريميئم"}
});



Object.assign(STORE_NODE_TRANSLATIONS,{
"suit emrady":{ur:"سوٹ پر کڑھائی",sd:"سوٽ تي ڀرت"},
"Shirt trouser":{ur:"شرٹ اور ٹراؤزر",sd:"شرٽ ۽ ٽرائوزر"},
"Shirt and trouser":{ur:"شرٹ اور ٹراؤزر",sd:"شرٽ ۽ ٽرائوزر"},
"Salwar aur kameez":{ur:"شلوار اور قمیض",sd:"شلوار ۽ قميص"},
"Saturn trouser dupatta":{ur:"ساٹن ٹراؤزر اور دوپٹہ",sd:"ساٽن ٽرائوزر ۽ دوپٽو"},
"Around the fabric":{ur:"کپڑے کے کناروں پر کام",sd:"ڪپڙي جي ڪنارن تي ڪم"},
"Hot cool":{ur:"گرمی اور سردی دونوں موسم",sd:"گرمي ۽ سردي ٻنهي موسمن لاءِ"},
"Hot":{ur:"گرم موسم",sd:"گرم موسم"},
"Cool":{ur:"سرد موسم",sd:"ٿڌي موسم"},
"Colour brown length 5 mtr":{ur:"بھورا رنگ، لمبائی 5 میٹر",sd:"ناسي رنگ، ڊيگهه 5 ميٽر"}
});


Object.assign(STORE_NODE_TRANSLATIONS,{"نبی سر روڈ میں ڈیلیوری دستیاب ہے — ابتدائی ڈیلیوری چارج صرف 150 روپے":{"en":"Delivery is available in Nabi Sar Road — starting delivery charge is only Rs. 150"},"لباسِ راحت · خوبصورتی، نفاست اور اعتماد":{"en":"LIBAAS E RAAHAT · Beauty, elegance and confidence"},"ہوم":{"en":"Home"},"کلیکشن":{"en":"Collection"},"ہمارے بارے میں":{"en":"About Us"},"ایڈمن":{"en":"Admin"},"کارٹ":{"en":"Cart"},"ماشاءاللہ":{"en":"MashaAllah"},"نفاست بھری کلیکشن":{"en":"A Collection of Elegance"},"لباسِ راحت پیش کرتا ہے":{"en":"LIBAAS E RAAHAT Presents"},"آپ کی خوبصورتی،":{"en":"Your Beauty,"},"آپ کے اپنے انداز میں":{"en":"Your Own Style"},"نفاست سے منتخب کیے گئے خوبصورت ملبوسات — ہر دن کو خاص بنانے کے لیے، اور ہر خاص لمحے کو یادگار بنانے کے لیے۔":{"en":"Beautifully selected outfits to make every day special and every occasion memorable."},"کلیکشن دریافت کریں":{"en":"Discover Collection"},"آپ کا کارٹ":{"en":"Your Cart"},"معیار، نفاست اور اعتماد — ایک ہی جگہ":{"en":"Quality, elegance and confidence — all in one place"},"لباسِ راحت":{"en":"LIBAAS E RAAHAT"},"نئی کلیکشن":{"en":"New Collection"},"خاص آپ کے لیے":{"en":"Just for you"},"منتخب کلیکشن":{"en":"Curated Collection"},"ہر انداز کے لیے":{"en":"For every style"},"سادہ اور محفوظ خریداری":{"en":"Simple and secure shopping"},"ذاتی توجہ":{"en":"Personal Care"},"آپ کا اعتماد ہماری ترجیح":{"en":"Your trust is our priority"},"ہماری کلیکشن":{"en":"Our Collection"},"اپنی پسند کا لباس منتخب کریں":{"en":"Choose an outfit you love"},"آپ کا اعتماد، ہماری ترجیح":{"en":"Your Trust, Our Priority"},"آسان خریداری اور ذاتی توجہ کے ساتھ":{"en":"Easy shopping with personal care"},"ریٹنگ":{"en":"Rating"},"★★★★★ بہت اچھا":{"en":"★★★★★ Excellent"},"★★★★ اچھا":{"en":"★★★★ Good"},"★★★ مناسب":{"en":"★★★ Fair"},"★★ کمزور":{"en":"★★ Poor"},"★ بہت خراب":{"en":"★ Very Poor"},"شنیل (Chenille)":{"en":"Chenille"},"بانا ڈورا (Bana Dora)":{"en":"Bana Dora"},"نئی تصاویر منتخب کرنے پر پرانی تصاویر کی جگہ یہ لگیں گی۔ کچھ منتخب نہ کریں تو پرانی تصاویر برقرار رہیں گی۔":{"en":"Selecting new images will replace the old ones. Leave this empty to keep the existing images."},"صرف JPG، PNG یا WEBP تصویر، زیادہ سے زیادہ 5 MB":{"en":"JPG, PNG or WEBP image only, maximum 5 MB"},"اکاؤنٹ موجود ہے مگر ابھی ایڈمن اجازت نہیں ملی۔":{"en":"Your account exists, but Admin permission has not yet been granted."},"یہ اعداد و شمار گمنام وزٹس پر مشتمل ہیں؛ کسی وزٹر کا نام یا فون نمبر جمع نہیں ہوتا۔":{"en":"These statistics contain anonymous visits only; visitor names and phone numbers are not collected."},"ویب سائٹ پر نمبر 1 دکھائیں":{"en":"Show number 1 on website"},"ویب سائٹ پر نمبر 2 دکھائیں":{"en":"Show number 2 on website"},"ویب سائٹ پر نمبر 3 دکھائیں":{"en":"Show number 3 on website"},"نمبر 1":{"en":"Number 1"},"نمبر 2":{"en":"Number 2"},"نمبر 3":{"en":"Number 3"},"یہ انتخاب صرف ایڈمن کرے گا۔ گاہک کو نمبر منتخب کرنے کا اختیار نہیں ہوگا۔":{"en":"Only the Admin can make this selection. Customers cannot choose the number."},"+ نیا شہر / علاقہ شامل کریں":{"en":"+ Add a new city / area"},"یہاں اپنا ایزی پیسہ، جاز کیش یا بینک اکاؤنٹ شامل کریں۔ گاہک کو یہی تفصیلات چیک آؤٹ پر دکھائی جائیں گی۔":{"en":"Add your Easypaisa, JazzCash or bank account here. Customers will see these details at checkout."},"اکاؤنٹ شامل کرنے کے بعد نیچے \"سیٹنگز محفوظ کریں\" لازمی دبائیں۔":{"en":"After adding an account, be sure to press \"Save Settings\" below."},"+ نیا اکاؤنٹ شامل کریں":{"en":"+ Add a new account"},"ایڈمن لاگ اِن محفوظ Supabase اکاؤنٹ سے ہوگا۔ پاس ورڈ اکاؤنٹ کی Auth Settings سے تبدیل ہوگا۔":{"en":"Admin login uses a secure Supabase account. Change the password in the account's Auth Settings."},"گاہک کا آرڈر پہلے نمبر پر بھیجا جائے گا؛ باقی دو متبادل رابطے ہیں۔":{"en":"Customer orders will be sent to the first number; the other two are backup contacts."},"ایڈمن نوٹیفکیشن":{"en":"Admin Notifications"},"نئے آرڈرز اور نئی کلیکشن کی اطلاعات یہاں محفوظ رہیں گی۔":{"en":"Notifications for new orders and new collections will be saved here."},"نوٹیفکیشن اجازت چیک / آن کریں":{"en":"Check / Enable Notification Permission"},"سب کو پڑھا ہوا کریں":{"en":"Mark All as Read"},"اجازت کی حالت چیک کرنے کے لیے اوپر والا بٹن دبائیں۔":{"en":"Press the button above to check notification permission status."},"نئی کلیکشن کا SMS":{"en":"New Collection SMS"},"گاہکوں کی فہرست تازہ کریں":{"en":"Refresh Customer List"},"فہرست لوڈ نہیں ہوئی۔":{"en":"The list could not be loaded."},"SMS پیغام":{"en":"SMS Message"},"ویب سائٹ نوٹیفکیشن":{"en":"Website Notification"},"منتخب کلیکشن کی Push اطلاع بھیجیں":{"en":"Send a Push Notification for the Selected Collection"},"کسٹمر فیڈبیک، تجاویز اور شکایات":{"en":"Customer Feedback, Suggestions and Complaints"},"تمام آرڈرز":{"en":"All Orders"},"نئے آرڈرز":{"en":"New Orders"},"زیرِ تکمیل":{"en":"In Progress"},"ڈیلیور شدہ":{"en":"Delivered"},"نئے ایڈمن کی ای میل":{"en":"New Admin Email"},"ایڈمن شامل کریں":{"en":"Add Admin"},"موجودہ ایڈمنز":{"en":"Current Admins"},"اجازت کی درخواستیں":{"en":"Access Requests"},"تمام ای میلز منتخب کریں":{"en":"Select All Emails"},"ای میل کا عنوان":{"en":"Email Subject"},"ای میل پیغام":{"en":"Email Message"},"السلام علیکم ورحمۃ اللہ وبرکاتہ!\n\n🌸 لباسِ راحت کی نئی کلیکشن آ گئی ہے! 🌸\n\nخوبصورت رنگ، دلکش ڈیزائن اور پسندیدہ ملبوسات آپ کے منتظر ہیں۔\nاپنی پسند کی نئی کلیکشن دیکھنے اور اپنا آرڈر دینے کے لیے ابھی ہماری ویب سائٹ وزٹ کریں:\n\n🛍️ ابھی کلیکشن دیکھیں اور آرڈر کریں:\nhttps://maqboolahmed241.github.io/libaas-e-rahat-store/\n\nلباسِ راحت — آپ کے ذوق اور پسند کا خوبصورت انتخاب۔\n\nآپ کی محبت، اعتماد اور حوصلہ افزائی ہمارے لیے بہت قیمتی ہے۔ ہم دعاگو ہیں کہ اللہ تعالیٰ آپ کے گھر کو خوشیوں، محبتوں اور برکتوں سے بھر دے۔\n\nاللہ پاک آپ کے رزق میں فراخی، کاروبار میں برکت، صحت و عافیت اور زندگی میں آسانیاں عطا فرمائے۔\nآپ اور آپ کے اہلِ خانہ کو ہمیشہ خوش و خرم، سلامت اور اپنی حفظ و امان میں رکھے۔ آمین یا رب العالمین۔\n\nبہت محبت اور دعاؤں کے ساتھ،\nٹیم لباسِ راحت\nLIBAAS E RAAHAT\n\n🌷 خوش رہیں، سلامت رہیں، آباد رہیں! 🌷":{"en":"Assalamu Alaikum!\n\n🌸 The new LIBAAS E RAAHAT collection has arrived! 🌸\n\nBeautiful colours, charming designs and your favourite outfits are waiting for you.\nVisit our website to explore the collection and place your order:\n\n🛍️ Explore the collection and order now:\nhttps://maqboolahmed241.github.io/libaas-e-rahat-store/\n\nLIBAAS E RAAHAT — a beautiful choice for your taste and style.\n\nYour love, trust and encouragement mean a great deal to us. We pray that Allah fills your home with happiness, love and blessings.\n\nMay Allah bless your livelihood and business, grant you health and wellbeing, and make life easy for you and your family. Ameen.\n\nWith love and prayers,\nTeam LIBAAS E RAAHAT\n\n🌷 Stay happy, safe and blessed! 🌷"}});
function applyStoreNodeTranslations(language,root){
 const target=root||document.body;if(!target)return;
 const translateNode=function(node){
  if(node.nodeType!==3)return;
  if(!STORE_TEXT_SOURCE.has(node))STORE_TEXT_SOURCE.set(node,node.nodeValue);
  const original=STORE_TEXT_SOURCE.get(node),trimmed=original.trim(),entry=STORE_NODE_TRANSLATIONS[trimmed];
  if(!entry)return;
  const translated=(entry&&entry[language])||trimmed;
  const leading=(original.match(/^\s*/)||[""])[0],trailing=(original.match(/\s*$/)||[""])[0];
  node.nodeValue=leading+translated+trailing;
 };
 if(target.nodeType===3){translateNode(target);return;}
 const walker=document.createTreeWalker(target,NodeFilter.SHOW_TEXT);let node;
 while((node=walker.nextNode()))translateNode(node);
}

function applyStoreLanguage(language){
 const lang=STORE_LANG_TEXT[language]?language:"en";
 document.documentElement.lang=lang;
 document.documentElement.dir="rtl";
 document.body.classList.toggle("store-english",lang==="en");
 document.title=lang==="en"?"LIBAAS E RAAHAT | Clothing & Style":"LIBAAS E RAAHAT | لباسِ راحت";
 document.querySelectorAll("[data-lr-i18n]").forEach(function(el){const key=el.getAttribute("data-lr-i18n");if(STORE_LANG_TEXT[lang][key]!==undefined)el.innerHTML=STORE_LANG_TEXT[lang][key];});
 applyStoreNodeTranslations(lang);
 applyStoreAttributeTranslations(lang);
 renderTopNotice();updateBrandMessageLanguage();
 if(typeof renderFooterContact==="function")renderFooterContact();
 if(typeof onShippingCountryChange==="function")onShippingCountryChange();
 const picker=document.getElementById("storeLanguageSelect");if(picker)picker.value=lang;
 if(typeof setProductViewMode==="function")setProductViewMode(productViewMode);
 try{localStorage.setItem("lr_store_language_v2",lang);}catch(e){}
}

applyStoreLanguage((function(){try{return localStorage.getItem('lr_store_language_v2')||'en';}catch(e){return 'en';}})());
const storeLanguageObserver=new MutationObserver(function(records){records.forEach(function(record){record.addedNodes.forEach(function(node){if(node.nodeType===3)applyStoreNodeTranslations(document.documentElement.lang,node);else if(node.nodeType===1)applyStoreNodeTranslations(document.documentElement.lang,node);});});applyStoreAttributeTranslations(document.documentElement.lang);});
storeLanguageObserver.observe(document.body,{childList:true,subtree:true});

function translateStoreRuntimeMessage(value,language){
 const source=String(value==null?"":value);
 const exact=STORE_NODE_TRANSLATIONS[source];
 if(exact&&exact[language])return exact[language];
 const keys=Object.keys(STORE_NODE_TRANSLATIONS).sort(function(a,b){return b.length-a.length;});
 for(const key of keys){
  if(source.indexOf(key)===0){
   const entry=STORE_NODE_TRANSLATIONS[key];
   if(entry&&entry[language])return entry[language]+source.slice(key.length);
  }
 }
 return source;
}
(function(){
 const nativeAlert=window.alert.bind(window),nativeConfirm=window.confirm.bind(window),nativePrompt=window.prompt.bind(window);
 window.alert=function(message){return nativeAlert(translateStoreRuntimeMessage(message,document.documentElement.lang||"en"));};
 window.confirm=function(message){return nativeConfirm(translateStoreRuntimeMessage(message,document.documentElement.lang||"en"));};
 window.prompt=function(message,defaultValue){return nativePrompt(translateStoreRuntimeMessage(message,document.documentElement.lang||"en"),defaultValue);};
})();


async function lookupStoreOrder(){
 const no=(document.getElementById("trackOrderNo")?.value||"").trim();
 const phone=(document.getElementById("trackPhone")?.value||"").trim();
 const msg=document.getElementById("trackingMessage"),result=document.getElementById("trackingResult"),btn=document.getElementById("trackOrderBtn");
 result.classList.remove("show");result.innerHTML="";
 if(!no||!phone){msg.textContent="براہ کرم آرڈر نمبر اور موبائل نمبر دونوں درج کریں۔";return;}
 btn.disabled=true;btn.textContent="آرڈر تلاش ہو رہا ہے…";msg.textContent="";
 try{
  const {data,error}=await db.rpc("track_store_order",{p_order_no:no,p_phone:phone});
  if(error)throw error;
  const o=data;
  if(!o){msg.textContent="اس آرڈر نمبر اور موبائل نمبر کا ریکارڈ نہیں ملا۔ دونوں دوبارہ چیک کریں۔";return;}
  const en=document.documentElement.lang==="en";
  const steps=en?[["Order Received","We have received your order."],["Order Confirmed","Your order has been confirmed."],["Parcel Packed","Your outfit has been carefully packed."],["Shipped","Your parcel is on its way."],["Delivered to Your Doorstep","Your order has been delivered. Thank you!"]]:[["آرڈر موصول ہوگیا","آپ کا آرڈر ہمیں موصول ہوگیا ہے۔"],["آرڈر کنفرم ہوگیا","آپ کے آرڈر کی تصدیق ہوگئی ہے۔"],["پارسل پیک ہوگیا","آپ کا سوٹ احتیاط سے پیک کردیا گیا ہے۔"],["پارسل روانہ کر دیا گیا","آپ کا پارسل منزل کی طرف روانہ ہوچکا ہے۔"],["آپ کی دہلیز پر ڈیلیور ہوگیا","آپ کی خریداری مکمل ہوگئی۔ لباسِ راحت کا شکریہ!"]];
  const statusIndex={pending:0,confirmed:1,packed:2,shipped:3,delivered:4};
  const idx=statusIndex[o.status];
  const cancelled=["cancelled","returned","refunded"].includes(o.status);
  const terminalNotice=o.status==="returned"?(en?"Your order was returned. Please contact Libaas-e-Rahat for assistance.":"آپ کا آرڈر واپس ہوگیا ہے۔ مزید رہنمائی کے لیے لباسِ راحت سے رابطہ کریں۔"):o.status==="refunded"?(en?"Your refund has been processed. Please contact us if you need help.":"آپ کے آرڈر کی رقم واپس کردی گئی ہے۔ مزید معلومات کے لیے ہم سے رابطہ کریں۔"):(en?"Your order was cancelled. Please contact Libaas-e-Rahat for assistance.":"آپ کا آرڈر منسوخ کر دیا گیا ہے۔ مزید معلومات کے لیے لباسِ راحت سے رابطہ کریں۔");
  const stepHtml=steps.map((x,i)=>'<div class="tracking-step '+(!cancelled&&idx!==undefined&&i<idx?"done":!cancelled&&i===idx?"current":"")+'"><div class="tracking-step-icon">'+(!cancelled&&idx!==undefined&&i<idx?"✓":i+1)+'</div><div><b>'+x[0]+'</b><small>'+x[1]+'</small><span class="step-state">'+(!cancelled&&idx!==undefined&&i<idx?(en?"Completed":"مکمل"):!cancelled&&i===idx?(en?"Current stage":"موجودہ مرحلہ"):(en?"Upcoming":"ابھی باقی ہے"))+'</span></div></div>').join("");
  const date=o.created_at?new Date(o.created_at).toLocaleDateString("ur-PK"):"";
  result.innerHTML='<div class="tracking-order-meta"><b>آرڈر نمبر: '+String(o.order_no||"")+'</b><br><small>آرڈر کی تاریخ: '+date+'</small></div>'+(cancelled?'<div class="tracking-cancelled">'+terminalNotice+'</div>':'<div style="text-align:center;font-weight:900;color:#9a7534;margin-bottom:8px">'+(idx===4?(en?"Congratulations! Your parcel has arrived 🌸":"مبارک ہو! آپ کا پارسل پہنچ گیا 🌸"):steps[idx??0][0])+'</div>'+stepHtml)+'<div style="border-top:1px solid #eadfd2;margin-top:12px;padding-top:12px"><b>'+(en?'Order Items':'آرڈر کی اشیاء')+'</b><div style="font-size:13px;line-height:1.9;margin-top:6px">'+(Array.isArray(o.items)?o.items.map(x=>String(x.name||"سوٹ")+" × "+Number(x.quantity||1)).join("<br>"):"")+'</div><b style="display:block;margin-top:8px">'+(en?"Total: ":"کل رقم: ")+Number(o.total||0).toLocaleString("en-PK")+' PKR</b></div>';
  result.classList.add("show");
 }catch(e){console.error("Order tracking lookup:",e);msg.textContent="اس وقت اسٹیٹس حاصل نہیں ہوسکا۔ براہ کرم کچھ دیر بعد دوبارہ کوشش کریں۔";}
 finally{btn.disabled=false;btn.textContent="آرڈر کا اسٹیٹس دیکھیں";}
}
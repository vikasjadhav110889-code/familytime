/* FamilyTime app — demo SPA. Production API mapping is documented in README.md */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>localStorage.setItem(k,JSON.stringify(v))};
const inr=n=>"₹"+Number(n||0).toLocaleString("en-IN");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(msg,ms=3200){const t=$("#toast");t.textContent=msg;t.classList.remove("hidden");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.add("hidden"),ms)}
function hashPw(p){let h=0;for(let i=0;i<p.length;i++)h=(h*31+p.charCodeAt(i))|0;return "h"+Math.abs(h)}
/* seed demo user */
(function(){const u=store.get("ft_users",[]);if(!u.find(x=>x.email==="demo@familytime.in")){u.push({name:"Demo Family",email:"demo@familytime.in",pass:hashPw("demo123")});store.set("ft_users",u)}})();

let state={user:store.get("ft_session",null), wishlist:store.get("ft_wishlist",[]), cat:"All",
 cart:null, wiz:1, pendingNav:null, plan:store.get("ft_plan",{who:"Family",people:2,city:"",date:""})};
const allEvents=()=>[...EVENTS,...store.get("ft_customEvents",[])];
const takenSeats=id=>{const s=new Set();let h=[...id].reduce((a,c)=>a+c.charCodeAt(0),0);for(let i=0;i<28;i++){h=(h*37+i*11)%100;s.add(SEAT_ROWS[h%10]+((h%12)+1))}return s};

/* ---------- NAV ---------- */
function show(view){$$(".view").forEach(v=>v.classList.add("hidden"));$("#view-"+view)?.classList.remove("hidden");$$(".navlink").forEach(b=>b.classList.toggle("active",b.dataset.nav===view||(view==="detail"&&b.dataset.nav==="home")));window.scrollTo({top:0});if(view==="trips")renderTrips()}
function requireAuth(next){if(state.user)return true;state.pendingNav=next;openAuth("login");toast("Please login / sign up to continue 🔐");return false}
document.addEventListener("click",e=>{const n=e.target.closest("[data-nav]");if(n){e.preventDefault();const v=n.dataset.nav;if(v==="trips"&&!requireAuth("trips"))return;show(v)}});

/* ---------- AUTH ---------- */
let authMode="login";
function openAuth(mode="login"){authMode=mode;$("#authModal").classList.remove("hidden");syncAuthTabs()}
function syncAuthTabs(){$("#tabLogin").classList.toggle("on",authMode==="login");$("#tabSignup").classList.toggle("on",authMode==="signup");$("#nameField").classList.toggle("hidden",authMode==="login");$("#phoneField").classList.toggle("hidden",authMode==="login");$("#authSubmit").textContent=authMode==="login"?"Login":"Create account";$("#authError").textContent=""}
$("#authBtn").onclick=()=>openAuth("login");$("#authClose").onclick=()=>$("#authModal").classList.add("hidden");
$("#tabLogin").onclick=()=>{authMode="login";syncAuthTabs()};$("#tabSignup").onclick=()=>{authMode="signup";syncAuthTabs()};
$("#authModal").addEventListener("click",e=>{if(e.target.id==="authModal")e.currentTarget.classList.add("hidden")});
$("#authForm").onsubmit=e=>{e.preventDefault();const email=$("#authEmail").value.trim().toLowerCase(),pass=$("#authPass").value,err=$("#authError");
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return err.textContent="Enter a valid email address.";
 if(pass.length<6)return err.textContent="Password must be at least 6 characters.";
 const users=store.get("ft_users",[]);
 if(authMode==="signup"){const name=$("#authName").value.trim();if(name.length<2)return err.textContent="Enter your full name.";
   if(users.find(u=>u.email===email))return err.textContent="Account already exists — please login.";
   const u={name,email,pass:hashPw(pass),phone:$("#authPhone").value.trim()};users.push(u);store.set("ft_users",users);login(u);toast("Welcome to FamilyTime, "+name.split(" ")[0]+"! 🎉")}
 else{const u=users.find(u=>u.email===email&&u.pass===hashPw(pass));if(!u)return err.textContent="Invalid email or password. Try the demo account below.";login(u);toast("Welcome back, "+u.name.split(" ")[0]+"! 👋")}};
function login(u){state.user={name:u.name,email:u.email};store.set("ft_session",state.user);$("#authModal").classList.add("hidden");syncUserUI();if(state.pendingNav){show(state.pendingNav);state.pendingNav=null}}
$("#logoutBtn").onclick=()=>{state.user=null;localStorage.removeItem("ft_session");syncUserUI();show("home");toast("Logged out. See you soon! 👋")};
function syncUserUI(){const u=state.user;$("#authBtn").classList.toggle("hidden",!!u);$("#logoutBtn").classList.toggle("hidden",!u);const c=$("#userChip");c.classList.toggle("hidden",!u);if(u)c.textContent="👤 "+u.name+(store.get("ft_verified_"+u.email,false)?" · 🆔 Verified":"");$("#wishCount").textContent=state.wishlist.length;$("#tripCount").textContent=store.get("ft_bookings",[]).length;$("#tripCount").classList.toggle("hidden",!store.get("ft_bookings",[]).length)}

/* ---------- DISCOVER ---------- */
function initFilters(){const cities=[...new Set(allEvents().map(e=>e.city))].sort();$("#cityFilter").innerHTML='<option value="">All Cities</option>'+cities.map(c=>`<option>${esc(c)}</option>`).join("");
 $("#planCity").innerHTML='<option value="">Anywhere</option>'+cities.map(c=>`<option ${state.plan.city===c?"selected":""}>${esc(c)}</option>`).join("");$("#planWho").value=state.plan.who||"Family";$("#planPeople").value=String(state.plan.people||2);if(state.plan.date)$("#planDate").value=state.plan.date;
 $("#catChips").innerHTML=CATEGORIES.map(c=>`<button type="button" class="chip ${c==="All"?"on":""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
 $$("#catChips .chip").forEach(ch=>ch.onclick=()=>{state.cat=ch.dataset.cat;$$("#catChips .chip").forEach(x=>x.classList.toggle("on",x===ch));renderEvents()})}
function eventCard(e){const wished=state.wishlist.includes(e.id);return `<article class="card">
 <div class="poster ${e.grad}"><span aria-hidden="true">${e.emoji}</span>${e.exclusive?'<span class="tag">⭐ EXCLUSIVE · Not on BookMyShow</span>':""}<button class="heart ${wished?"on":""}" data-wish="${e.id}" aria-label="Wishlist ${esc(e.title)}">${wished?"♥":"♡"}</button></div>
 <div class="card-body"><h3>${esc(e.title)}</h3><p class="meta">📍 ${esc(e.city)} · ${esc(e.venue)}</p><p class="meta">🗓️ ${e.date} · ${e.time} · ${esc(e.category)}${e.family?" · 👨‍👩‍👧 Family":""}</p><p class="meta">⭐ ${e.rating} (${e.reviews.toLocaleString("en-IN")} reviews)</p>
 <div class="price-row"><span class="price">${inr(e.price)}<small> onwards</small></span><button class="btn primary small" data-view="${e.id}">View & Book</button></div></div></article>`}
function filtered(){let list=allEvents();const q=$("#q").value.trim().toLowerCase(),city=$("#cityFilter").value,date=$("#dateFilter").value;
 if(q)list=list.filter(e=>(e.title+" "+e.venue+" "+e.city+" "+e.category).toLowerCase().includes(q));
 if(city)list=list.filter(e=>e.city===city);if(date)list=list.filter(e=>e.date===date);
 if(state.cat!=="All")list=list.filter(e=>e.category===state.cat);
 if($("#onlyExclusive").checked)list=list.filter(e=>e.exclusive);if($("#familyOnly").checked)list=list.filter(e=>e.family);
 const mp=Number($("#maxPrice").value);if(mp>0)list=list.filter(e=>e.price<=mp);
 const s=$("#sortBy").value;list.sort((a,b)=>s==="priceLow"?a.price-b.price:s==="priceHigh"?b.price-a.price:s==="rating"?b.rating-a.rating:s==="date"?a.date.localeCompare(b.date):b.reviews-a.reviews);return list}
function renderEvents(){const list=filtered();$("#eventGrid").innerHTML=list.map(eventCard).join("");$("#exclusiveGrid").innerHTML=allEvents().filter(e=>e.exclusive).slice(0,4).map(eventCard).join("");$("#resultCount").textContent=list.length+" show(s) found";$("#emptyState").classList.toggle("hidden",list.length>0);bindCards()}
function bindCards(){$$("[data-view]").forEach(b=>b.onclick=()=>openDetail(b.dataset.view));$$("[data-wish]").forEach(b=>b.onclick=()=>{const id=b.dataset.wish;state.wishlist=state.wishlist.includes(id)?state.wishlist.filter(x=>x!==id):[...state.wishlist,id];store.set("ft_wishlist",state.wishlist);syncUserUI();renderEvents();toast(state.wishlist.includes(id)?"Added to wishlist ♥":"Removed from wishlist")})}
$("#searchForm").onsubmit=e=>{e.preventDefault();renderEvents();$("#eventGrid").scrollIntoView({behavior:"smooth"})};
$("#plannerForm").onsubmit=e=>{e.preventDefault();state.plan={who:$("#planWho").value,people:+$("#planPeople").value,city:$("#planCity").value,date:$("#planDate").value};store.set("ft_plan",state.plan);
 $("#cityFilter").value=state.plan.city;$("#dateFilter").value=state.plan.date;if(state.plan.who==="Family")$("#familyOnly").checked=true;renderEvents();
 toast(`Lovely! Showing shows for your ${state.plan.who.toLowerCase()} of ${state.plan.people} ❤️`);document.querySelector("#eventGrid").scrollIntoView({behavior:"smooth"})};
["cityFilter","dateFilter","sortBy"].forEach(id=>$("#"+id).addEventListener("change",renderEvents));
["onlyExclusive","familyOnly","maxPrice"].forEach(id=>$("#"+id).addEventListener("input",renderEvents));
$("#clearFilters").onclick=()=>{$("#q").value="";$("#cityFilter").value="";$("#dateFilter").value="";$("#maxPrice").value="";$("#onlyExclusive").checked=$("#familyOnly").checked=false;state.cat="All";initFilters();renderEvents()};
$("#wishlistBtn").onclick=()=>{if(!state.wishlist.length)return toast("Your wishlist is empty — tap ♡ on any show");const names=allEvents().filter(e=>state.wishlist.includes(e.id)).map(e=>e.title);toast("♥ Wishlist: "+names.join(" · "),6000)};

/* ---------- DETAIL + SEATS ---------- */
let detailEvent=null,selectedSeats=new Set();
function openDetail(id){detailEvent=allEvents().find(e=>e.id===id);if(!detailEvent)return;selectedSeats=new Set();show("detail");renderDetail()}
function renderDetail(){const e=detailEvent,taken=takenSeats(e.id);let seats="";
 SEAT_ROWS.forEach(r=>{seats+=`<div class="seat-row"><span class="meta" style="width:16px">${r}</span>`;for(let n=1;n<=12;n++){const id=r+n,tk=taken.has(id),prem="AB".includes(r);seats+=`<button class="seat ${tk?"taken":""} ${prem?"premium":""}" data-seat="${id}" ${tk?"disabled":""} aria-label="Seat ${id}">${n}</button>`}seats+="</div>"});
 $("#detailWrap").innerHTML=`<div class="wrap"><button class="link" onclick="show('home')">← All shows</button>
 <div class="detail-hero" style="margin-top:1rem"><div class="detail-poster ${e.grad}">${e.emoji}</div>
 <div style="flex:1;min-width:260px"><h2 style="margin:.2rem 0">${esc(e.title)} ${e.exclusive?'<span class="pill">⭐ Exclusive — not on BookMyShow</span>':""}</h2>
 <p class="meta">📍 ${esc(e.venue)}, ${esc(e.city)} · 🗓️ ${e.date} at ${e.time} · ⏱️ ${esc(e.duration||"")}</p><p class="meta">⭐ ${e.rating} · ${e.reviews.toLocaleString("en-IN")} reviews · ${esc(e.category)} ${e.family?"· 👨‍👩‍👧 Family friendly":""}</p><p>${esc(e.desc||"")}</p>
 <p class="price" style="font-size:1.3rem">${inr(e.price)} <small>per ticket (Premium rows A–B +₹300)</small></p>
 <label>Show date <input type="date" id="dDate" value="${e.date}"></label></div></div>
 <div class="seatmap"><div class="screen">SCREEN / STAGE</div>
 <div class="group-bar"><span>👨‍👩‍👧 We're</span><select id="groupSize" aria-label="Group size">${[1,2,3,4,5,6,8,10].map(n=>`<option ${n===+state.plan.people?"selected":""}>${n}</option>`).join("")}</select><span>people</span><button class="btn primary small" id="bestSeats" type="button">✨ Pick best seats together</button><span class="hint">…or tap seats yourself</span></div>
 ${seats}<div class="legend"><span>⬜ Available</span><span>🟩 Selected</span><span>⬛ Sold out</span><span>🟨 Premium (A–B)</span></div>
 <p id="seatInfo" class="hint">Select seats to continue</p><div class="share-row" style="justify-content:center"><button class="btn primary" id="toCheckout" disabled>Select seats first</button><button class="btn ghost" id="justShow" disabled>✅ Just book this show — done</button></div><p class="hint">"Just book" skips travel & stay completely. The other button lets you add them if you wish.</p></div></div>`;
 $$(".seat:not(.taken)").forEach(b=>b.onclick=()=>{const id=b.dataset.seat;selectedSeats.has(id)?selectedSeats.delete(id):selectedSeats.add(id);b.classList.toggle("sel");syncSeatInfo()});
 enhanceDates($("#detailWrap"));
 $("#bestSeats").onclick=()=>{const n=+$("#groupSize").value;state.plan.people=n;store.set("ft_plan",state.plan);const taken=takenSeats(e.id);selectedSeats=new Set();
  const rows=["E","D","F","C","G","B","H","A","I","J"];outer:for(const r of rows){for(let start=3;start<=8;start++){const block=Array.from({length:n},(_,i)=>r+(start+i));if(block.every(id=>!taken.has(id))){block.forEach(id=>selectedSeats.add(id));break outer}}}
  if(selectedSeats.size<n){for(const r of rows)for(let i=1;i<=12&&selectedSeats.size<n;i++){const id=r+i;if(!taken.has(id))selectedSeats.add(id)}}
  $$(".seat").forEach(b=>b.classList.toggle("sel",selectedSeats.has(b.dataset.seat)));syncSeatInfo();toast(`✨ ${selectedSeats.size} seats together, side by side — sorted!`)};
 $("#toCheckout").onclick=()=>startCheckout(false);$("#justShow").onclick=()=>startCheckout(true)}
function seatPrice(id){return detailEvent.price+("AB".includes(id[0])?300:0)}
function syncSeatInfo(){const n=selectedSeats.size,total=[...selectedSeats].reduce((a,id)=>a+seatPrice(id),0);$("#seatInfo").textContent=n?`${n} seat(s): ${[...selectedSeats].join(", ")} · ${inr(total)}`:"Select seats to continue";const b=$("#toCheckout");b.disabled=!n;b.textContent=n?`Plan more (travel/stay optional) — ${inr(total)} →`:"Select seats first";const j=$("#justShow");if(j)j.disabled=!n}

/* ---------- CHECKOUT ---------- */
function startCheckout(onlyShow=false){if(!requireAuth(null))return;const count=Math.max(1,selectedSeats.size);state.cart={kind:"show",event:detailEvent,seats:[...selectedSeats],travel:null,stay:null,nights:1,rooms:1,travellers:Array.from({length:count},(_,i)=>({name:i===0?state.user.name:""})),verified:store.get("ft_verified_"+state.user.email,false)};
 show("checkout");$("#soloSetup").classList.add("hidden");$$(".destCity").forEach(x=>x.textContent=detailEvent.city);
 const cities=[...new Set(allEvents().map(e=>e.city))].sort();$("#homeCity").innerHTML='<option value="">Choose…</option>'+cities.map(c=>`<option ${store.get("ft_home","")===c?"selected":""}>${esc(c)}</option>`).join("");
 if(store.get("ft_home",""))$("#fromCity").value=store.get("ft_home","");
 $("#travelBody").classList.add("hidden");$("#stayBody").classList.add("hidden");$("#paymentPanel").classList.add("hidden");$("#payNowBtn").classList.add("hidden");$("#reviewPayBtn").classList.remove("hidden");
 renderTravel();renderStays();renderTravellers();updateSmart();syncSummary();
 if(onlyShow){toast("Show only — no travel, no stay, no fuss ✅ Just add names, verify ID & pay");setTimeout(()=>$("#familyPanel").scrollIntoView({behavior:"smooth"}),350)}}
function startSolo(kind){if(!requireAuth(null))return;const city=state.plan.city||"Goa";state.cart={kind,event:null,city,date:state.plan.date||"",seats:[],travel:null,stay:null,nights:1,rooms:1,travellers:Array.from({length:+state.plan.people||2},(_,i)=>({name:i===0?state.user.name:""})),verified:store.get("ft_verified_"+state.user.email,false)};
 detailEvent=null;show("checkout");$$(".destCity").forEach(x=>x.textContent=city);
 const cities=[...new Set(allEvents().map(e=>e.city))].sort();$("#homeCity").innerHTML='<option value="">Choose…</option>'+cities.map(c=>`<option ${store.get("ft_home","")===c?"selected":""}>${esc(c)}</option>`).join("");
 $("#soloSetup").classList.remove("hidden");$("#soloTitle").textContent=kind==="travel"?"🚌 Book travel on its own":"🏨 Book a stay on its own";
 $("#soloCity").innerHTML=cities.map(c=>`<option ${c===city?"selected":""}>${esc(c)}</option>`).join("");$("#soloDate").value=state.cart.date;$("#soloPeople").value=String(state.cart.travellers.length);
 $("#travelBody").classList.toggle("hidden",kind!=="travel");$("#stayBody").classList.toggle("hidden",kind!=="stay");
 $("#paymentPanel").classList.add("hidden");$("#payNowBtn").classList.add("hidden");$("#reviewPayBtn").classList.remove("hidden");
 renderTravel();renderStays();renderTravellers();updateSmart();syncSummary();toast(kind==="travel"?"Travel only 🚌 — pick a ride, pay, done":"Stay only 🏨 — pick a place, pay, done")}
document.addEventListener("click",e=>{const s=e.target.closest("[data-solo]");if(s)startSolo(s.dataset.solo);if(e.target.closest("[data-scroll-events]"))$("#eventGrid").scrollIntoView({behavior:"smooth"})});
["soloCity","soloDate","soloPeople"].forEach(id=>document.addEventListener("change",e=>{if(e.target.id!==id||!state.cart||state.cart.event)return;state.cart.city=$("#soloCity").value;state.cart.date=$("#soloDate").value;$$(".destCity").forEach(x=>x.textContent=state.cart.city);renderTravel(currentMode);renderStays();syncSummary()}));
function updateSmart(){if(!state.cart)return;const e=state.cart.event;
 if(!e){$("#smartBanner").innerHTML=state.cart.kind==="travel"?`🚌 <b>Booking travel only</b> to ${esc(state.cart.city)} — no show, no stay unless you add them. Fully independent.`:`🏨 <b>Booking a stay only</b> in ${esc(state.cart.city)} — no show, no travel unless you add them. Fully independent.`;$("#localTips").classList.add("hidden");$("#travelHint").textContent="Standalone travel — pick any ride, pay, done.";$("#stayHint").textContent="Standalone stay — pick any place, pay, done.";return}
 const home=$("#homeCity").value,same=home&&home===e.city,late=parseInt(e.time)>=19;
 store.set("ft_home",home);if(home)$("#fromCity").value=home;
 $("#smartBanner").innerHTML=same?`🏠 <b>This show is in your city (${esc(e.city)})!</b> No travel or stay needed — just book, show up and enjoy. We've hidden the pushy stuff below; it's there only if you want it.`
  :home?`✈️ <b>You're travelling ${esc(home)} → ${esc(e.city)} for this one.</b> Most families add their ride first, then a stay if the show runs late. Both are optional — add only what fits.`
  :`🎟️ <b>Your show is booked-in-progress: ${esc(e.title)}, ${esc(e.city)}.</b> Tell us your home city above and we'll only suggest travel/stay if it actually makes sense. Everything below is your choice.`;
 $("#localTips").classList.toggle("hidden",!same);
 $("#travelHint").textContent=same?"Not needed for a hometown show — but available if someone's coming from out of town.":"Optional. Buses, trains, flights & cabs from RedBus, IRCTC, ixigo, MakeMyTrip, EaseMyTrip & Ola.";
 $("#stayHint").textContent=same?"Only if guests are visiting or you fancy a staycation.":late?"💡 This show starts late ("+e.time+") — many families add a stay nearby instead of travelling back at night. Still your call.":"Optional. Add only if you'd rather not travel back the same day.";
 if(!same&&home){$("#travelBody").classList.remove("hidden")}}
$("#homeCity").addEventListener("change",()=>{updateSmart();renderTravel(currentMode);syncSummary()});
function renderItinerary(){const el=$("#itineraryPreview");if(!el||!state.cart)return;const c=state.cart,t=totals();if(!t)return;
 el.innerHTML=`<div class="t-item"><span class="t-dot">🏠</span><div><b>Leave together</b><p class="meta">${c.travel?esc(c.travel.provider)+" · "+esc(c.travel.depart||""):"Travel: you're managing this yourselves"}</p></div></div>
 ${c.event?`<div class="t-item"><span class="t-dot">🎟️</span><div><b>${esc(c.event.title)}</b><p class="meta">${c.event.date} · ${c.event.time} · ${esc(c.event.venue)}, ${esc(c.event.city)} · Seats ${c.seats.join(", ")}</p></div></div>`:`<div class="t-item"><span class="t-dot">${c.kind==="travel"?"🚌":"🏨"}</span><div><b>${c.kind==="travel"?"Travel to "+esc(c.city):"Stay in "+esc(c.city)}</b><p class="meta">${esc(c.date||"Date to confirm")} · standalone booking, no show attached</p></div></div>`}
 <div class="t-item"><span class="t-dot">🏨</span><div><b>${c.stay?esc(c.stay.name):"Head home after the show"}</b><p class="meta">${c.stay?$("#nights").value+" night(s) · "+$("#rooms").value+" room(s)":"No stay booked"}</p></div></div>
 <div class="t-item"><span class="t-dot">❤️</span><div><b>${inr(t.total)} total · ${inr(Math.ceil(t.total/t.pax))} each</b><p class="meta">Split between ${t.pax} ${t.pax===1?"person":"people"} — no awkward money chats later</p></div></div>`}
function travelOptions(){return TRAVEL_TEMPLATES.map((t,i)=>({...t,id:"t"+i}))}
function renderTravel(mode=""){const list=travelOptions().filter(t=>!mode||t.mode===mode);$("#travelList").innerHTML=list.map(t=>`<div class="option ${state.cart.travel?.id===t.id?"sel":""}"><div><b>${t.mode==="Bus"?"🚌":t.mode==="Train"?"🚆":t.mode==="Flight"?"✈️":"🚕"} ${esc(t.provider)}</b><p class="meta">${esc($("#fromCity").value||"Your City")} → ${esc(state.cart?.event?.city||state.cart?.city||"")} · ${t.depart} → ${t.arrive} · ${t.dur}</p><span class="pill">${esc(t.tag)}</span></div><div style="text-align:right"><div class="price">${inr(t.price)}${t.mode==="Cab"?"/vehicle":"/person"}</div><button class="btn primary small" data-travel="${t.id}">${state.cart.travel?.id===t.id?"✓ Added":"Add to trip"}</button> <a class="btn ghost small" href="${t.url}" target="_blank" rel="noopener">Book on ${esc(t.partner)} ↗</a></div></div>`).join("")||'<p class="hint">No options in this mode.</p>';
 $$("[data-travel]").forEach(b=>b.onclick=()=>{const t=travelOptions().find(x=>x.id===b.dataset.travel);state.cart.travel=state.cart.travel?.id===t.id?null:t;renderTravel(currentMode);syncSummary();toast(state.cart.travel?`${t.mode} added to your trip ✓`:"Travel removed")})}
let currentMode="";$$(".mode-chip").forEach(c=>c.onclick=()=>{currentMode=c.dataset.mode;$$(".mode-chip").forEach(x=>x.classList.toggle("on",x===c));renderTravel(currentMode)});
$("#fromCity").addEventListener("input",()=>renderTravel(currentMode));
function filteredStays(){return STAYS.filter(s=>(!$("#stayType").value||s.type===$("#stayType").value)&&(!$("#stayFamily").checked||s.family)&&(!$("#stayPool").checked||s.pool)&&(!$("#stayPet").checked||s.pet))}
function renderStays(){$("#stayList").innerHTML=filteredStays().map(s=>`<div class="option ${state.cart.stay?.id===s.id?"sel":""}"><div><b>${s.emoji} ${esc(s.name)}</b> <span class="meta">${esc(s.type)} · ${esc(s.area)}, ${esc(state.cart?.event?.city||state.cart?.city||"")}</span><p class="meta">⭐ ${s.rating} · ${s.amenities.map(esc).join(" · ")}</p></div><div style="text-align:right"><div class="price">${inr(s.price)}/night</div><button class="btn primary small" data-stay="${s.id}">${state.cart.stay?.id===s.id?"✓ Added":"Add to trip"}</button> <a class="btn ghost small" href="${s.url}" target="_blank" rel="noopener">View on ${esc(s.partner)} ↗</a></div></div>`).join("")||'<p class="hint">No stays match these filters — loosen them a bit.</p>';
 $$("[data-stay]").forEach(b=>b.onclick=()=>{const s=STAYS.find(x=>x.id===b.dataset.stay);state.cart.stay=state.cart.stay?.id===s.id?null:s;renderStays();syncSummary()})}
["stayType","stayFamily","stayPool","stayPet"].forEach(id=>$("#"+id).addEventListener("change",renderStays));
["nights","rooms"].forEach(id=>$("#"+id).addEventListener("input",()=>{state.cart.nights=Math.max(1,+$("#nights").value||1);state.cart.rooms=Math.max(1,+$("#rooms").value||1);syncSummary()}));
$("#addTravelBtn").onclick=()=>{$("#travelBody").classList.remove("hidden");$("#travelBody").scrollIntoView({behavior:"smooth",block:"center"})};
$("#addStayBtn").onclick=()=>{$("#stayBody").classList.remove("hidden");$("#stayBody").scrollIntoView({behavior:"smooth",block:"center"})};
$("#skipTravel").onclick=()=>{state.cart.travel=null;$("#travelBody").classList.add("hidden");renderTravel(currentMode);syncSummary();toast("No travel — got it 👍 You can add it anytime before paying")};
$("#skipStay").onclick=()=>{state.cart.stay=null;$("#stayBody").classList.add("hidden");renderStays();syncSummary();toast("No stay — got it 👍")};
$("#backToDetail").onclick=()=>{show("detail")};

/* travellers + ID */
function renderTravellers(){$("#travellerList").innerHTML=state.cart.travellers.map((t,i)=>`<label style="display:block;margin:.4rem 0">Traveller ${i+1} name <input data-trav="${i}" value="${esc(t.name)}" placeholder="Full name"></label>`).join("");$$("[data-trav]").forEach(inp=>inp.oninput=()=>state.cart.travellers[+inp.dataset.trav].name=inp.value);
 const v=state.cart.verified;$("#idStatus").innerHTML=v?'<span style="color:var(--ok)">✅ ID verified for this account — you\'re good to go.</span>':""}
$("#addTraveller").onclick=()=>{state.cart.travellers.push({name:""});renderTravellers();syncSummary()};
const ID_RULES={Aadhaar:{re:/^\d{4}\s?\d{4}\s?\d{4}$/,hint:"1234 5678 9012 (12 digits)"},PAN:{re:/^[A-Z]{5}[0-9]{4}[A-Z]$/i,hint:"ABCDE1234F"},"Passport":{re:/^[A-Z][0-9]{7}$/i,hint:"A1234567"},"Driving Licence":{re:/^[A-Z]{2}[0-9]{11,13}$/i,hint:"DL0420110012345"},"Voter ID":{re:/^[A-Z]{3}[0-9]{7}$/i,hint:"ABC1234567"}};
$("#verifyIdBtn").onclick=()=>{const type=$("#idType").value,name=$("#idName").value.trim(),num=$("#idNumber").value.trim(),st=$("#idStatus");
 if(!state.cart.verified&&name.length<3)return st.innerHTML='<span class="error">Enter the full name exactly as on the ID.</span>';
 const rule=ID_RULES[type];if(!rule.re.test(num))return st.innerHTML=`<span class="error">That doesn't look like a valid ${type}. Expected format: ${rule.hint}</span>`;
 state.cart.verified=true;if(state.user)store.set("ft_verified_"+state.user.email,true);syncUserUI();
 st.innerHTML=`<span style="color:var(--ok)">✅ ${type} verified for ${esc(name||state.user.name)} · ID ending ${esc(num.slice(-4))} (masked). In production this uses DigiLocker / ID-verification API.</span>`;toast("Govt ID verified ✅")};
/* payment toggle */
$$('input[name=pay]').forEach(r=>r.onchange=()=>{const card=r.value==="Card";$("#upiBox").classList.toggle("hidden",card);$("#cardBox").classList.toggle("hidden",!card)});
function totals(){const c=state.cart;if(!c)return null;const tickets=c.event?c.seats.reduce((a,id)=>a+seatPrice(id),0):0;const pax=Math.max(c.travellers.length,c.seats.length,1);
 const travel=c.travel?(c.travel.mode==="Cab"?c.travel.price:c.travel.price*pax):0;const stay=c.stay?c.stay.price*(+$("#nights")?.value||c.nights||1)*(+$("#rooms")?.value||c.rooms||1):0;
 const fee=Math.round((tickets+travel+stay)*0.02),tax=Math.round((tickets+travel+stay)*0.05),total=tickets+travel+stay+fee+tax;return{tickets,travel,stay,fee,tax,total,pax}}
function syncSummary(){const t=totals();if(!t)return;const c=state.cart;$("#summaryBox").innerHTML=`<h4>🧾 ${c.event?"Trip summary — "+esc(c.event.title):c.kind==="travel"?"Travel booking — "+esc(c.city):"Stay booking — "+esc(c.city)}</h4>
 ${c.event?`<div class="row"><span>🎟️ Tickets × ${c.seats.length} (${c.seats.join(", ")})</span><span>${inr(t.tickets)}</span></div>`:""}
 <div class="row"><span>${c.travel?`🚐 Travel: ${esc(c.travel.provider)} × ${c.travel.mode==="Cab"?"1 vehicle":t.pax+" pax"}`:"🚐 Travel: not added"}</span><span>${inr(t.travel)}</span></div>
 <div class="row"><span>${c.stay?`🏨 Stay: ${esc(c.stay.name)} · ${$("#nights").value} night(s) × ${$("#rooms").value} room(s)`:"🏨 Stay: not added"}</span><span>${inr(t.stay)}</span></div>
 <div class="row"><span>Convenience fee (2%)</span><span>${inr(t.fee)}</span></div><div class="row"><span>Taxes (5%)</span><span>${inr(t.tax)}</span></div>
 <div class="row total"><span>Total</span><span>${inr(t.total)}</span></div>
 <p class="hint">👨‍👩‍👧 Split: ${inr(Math.ceil(t.total/t.pax))} per person (${t.pax} traveller(s)) · Pay via UPI in one go — no need to pay each partner separately.</p>`;
 const st=$("#stickyTotal");if(st)st.textContent=`${inr(t.total)} · ${inr(Math.ceil(t.total/t.pax))}/person`;
 const ts=$("#travelStatus");if(ts)ts.textContent=c.travel?"✓ Added":"Optional";const ss=$("#stayStatus");if(ss)ss.textContent=c.stay?"✓ Added":"Optional";renderItinerary()}
/* user chooses when they're ready — no forced steps */
$("#reviewPayBtn").onclick=()=>{
 if(state.cart.kind==="travel"&&!state.cart.travel){$("#travelPanel").scrollIntoView({behavior:"smooth"});return toast("Pick a ride 🚌 — or go back and book a show/stay instead")}
 if(state.cart.kind==="stay"&&!state.cart.stay){$("#stayPanel").scrollIntoView({behavior:"smooth"});return toast("Pick a stay 🏨 — or go back and book a show/travel instead")}
 if(state.cart.travellers.some(t=>!t.name.trim())){$("#familyPanel").scrollIntoView({behavior:"smooth"});return toast("Just one thing: add every traveller's name 👨‍👩‍👧")}
 if(!state.cart.verified){$("#familyPanel").scrollIntoView({behavior:"smooth"});return toast("One quick Govt ID check and you're done 🆔")}
 $("#paymentPanel").classList.remove("hidden");$("#reviewPayBtn").classList.add("hidden");$("#payNowBtn").classList.remove("hidden");renderItinerary();$("#paymentPanel").scrollIntoView({behavior:"smooth"})};
$("#payNowBtn").onclick=()=>pay();
function luhn(n){let s=0,d=false;for(let i=n.length-1;i>=0;i--){let x=+n[i];if(d&&(x*=2)>9)x-=9;s+=x;d=!d}return n.length>=15&&s%10===0}
function pay(){const method=document.querySelector('input[name=pay]:checked').value,err=$("#payError");err.textContent="";
 if(method.includes("UPI")){const upi=$("#upiId").value.trim();if(!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(upi))return err.textContent="Enter a valid UPI ID (e.g. vikas@okhdfcbank / 98765@paytm)."}
 else{const num=$("#cardNum").value.replace(/\s/g,"");if(!luhn(num))return err.textContent="Card number looks invalid — check and retry.";if(!/^(0[1-9]|1[0-2])\/\d{2}$/.test($("#cardExp").value.trim()))return err.textContent="Expiry must be MM/YY.";if(!/^\d{3}$/.test($("#cardCvv").value))return err.textContent="Enter the 3-digit CVV."}
 const btn=$("#payNowBtn");btn.disabled=true;btn.textContent="Contacting "+method+"… ⏳";
 setTimeout(()=>{btn.disabled=false;btn.textContent="Pay & confirm ✓";completeBooking(method)},1200)}
function completeBooking(method){const t=totals(),c=state.cart;const ref="FT"+Date.now().toString(36).toUpperCase().slice(-8);
 const b={ref,eventId:c.event?.id||c.kind,title:c.event?.title||(c.kind==="travel"?"Travel to "+c.city:"Stay in "+c.city),city:c.event?.city||c.city,venue:c.event?.venue||(c.kind==="travel"?(c.travel?.provider||"Travel"):(c.stay?.name||"Stay")),date:c.event?($("#dDate")?.value||c.event.date):(c.date||"—"),time:c.event?.time||"",seats:c.seats,
  travel:c.travel?{provider:c.travel.provider,mode:c.travel.mode,price:t.travel}:null,stay:c.stay?{name:c.stay.name,price:t.stay,nights:+$("#nights").value,rooms:+$("#rooms").value}:null,
  travellers:c.travellers.map(x=>x.name),total:t.total,perPerson:Math.ceil(t.total/t.pax),method,status:"Confirmed",bookedAt:new Date().toLocaleString("en-IN")};
 const all=store.get("ft_bookings",[]);all.unshift(b);store.set("ft_bookings",all);syncUserUI();show("trips");
 toast(`🎉 You're all set! Booking ${ref} · ${inr(t.total)} via ${method} — share the plan with your group below 👇`,6000)}

/* ---------- MY TRIPS ---------- */
function renderTrips(){const list=store.get("ft_bookings",[]);$("#tripList").innerHTML=list.length?list.map(b=>`<article class="trip-card"><div class="row"><b>🎟️ ${esc(b.title)}</b><span class="pill ${b.status==="Cancelled"?"cancel":""}">${b.status}</span></div>
 <p class="meta">Ref <b>${b.ref}</b> · Booked ${b.bookedAt} · 📍 ${esc(b.venue)}, ${esc(b.city)} · 🗓️ ${b.date} ${b.time} · Seats: ${b.seats.join(", ")}</p>
 <p class="meta">${b.travel?`🚐 ${esc(b.travel.provider)} — ${inr(b.travel.price)}<br>`:""}${b.stay?`🏨 ${esc(b.stay.name)} · ${b.stay.nights} night(s) — ${inr(b.stay.price)}<br>`:""}👨‍👩‍👧 ${b.travellers.map(esc).join(", ")} · 💳 ${inr(b.total)} (${inr(b.perPerson)}/person)</p>
 ${b.status==="Confirmed"?`<div class="share-row"><a class="btn primary small" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`❤️ Our FamilyTime plan!\n🎟️ ${b.title} — ${b.date} ${b.time}\n📍 ${b.venue}, ${b.city} · Seats ${b.seats.join(", ")}${b.travel?"\n🚐 "+b.travel.provider:""}${b.stay?"\n🏨 "+b.stay.name:""}\n💳 ${inr(b.perPerson)} per person · Ref ${b.ref}`)}">💬 Share on WhatsApp</a><button class="btn ghost small" data-copy="${b.ref}">📋 Copy plan</button><button class="btn ghost small" data-cancel="${b.ref}">Cancel booking</button></div>`:""}</article>`).join(""):'<div class="empty"><h3>No trips yet 🧳</h3><p>Find a show and plan your first end-to-end FamilyTime trip.</p><button class="btn primary" data-nav="home">Discover shows</button></div>';
 $$("[data-copy]").forEach(btn=>btn.onclick=async()=>{const b=list.find(x=>x.ref===btn.dataset.copy);const text=`❤️ FamilyTime plan ${b.ref}: ${b.title}, ${b.date} ${b.time}, ${b.venue}, ${b.city}, Seats ${b.seats.join(", ")}, ${inr(b.perPerson)}/person`;try{await navigator.clipboard.writeText(text);toast("Plan copied — paste it anywhere 📋")}catch{toast(text,6000)}});
 $$("[data-cancel]").forEach(btn=>btn.onclick=()=>{if(!confirm("Cancel this booking? (Demo: instant full refund to source)"))return;const all=store.get("ft_bookings",[]);const b=all.find(x=>x.ref===btn.dataset.cancel);if(b)b.status="Cancelled";store.set("ft_bookings",all);renderTrips();toast("Booking cancelled · refund initiated ↩️")})}

/* ---------- ADD EVENT ---------- */
$("#addEventForm").onsubmit=e=>{e.preventDefault();if(!requireAuth(null))return;const f=new FormData(e.target),err=$("#addError");
 const ev={id:"c"+Date.now(),title:f.get("title").trim(),city:f.get("city").trim(),venue:f.get("venue").trim(),category:f.get("category"),date:f.get("date"),time:"18:00",price:+f.get("price"),rating:5.0,reviews:0,emoji:"🎪",grad:"g"+(1+Math.floor(Math.random()*6)),exclusive:true,family:!!f.get("family"),desc:f.get("desc").trim()||"Community event listed on FamilyTime.",duration:"—"};
 if(ev.title.length<3||ev.city.length<2||ev.venue.length<3)return err.textContent="Please fill Title, City and Venue properly.";
 if(!ev.date||ev.date<new Date().toISOString().slice(0,10))return err.textContent="Pick a future date for the event.";
 if(isNaN(ev.price)||ev.price<0)return err.textContent="Ticket price must be 0 or more.";
 const list=store.get("ft_customEvents",[]);list.push(ev);store.set("ft_customEvents",list);e.target.reset();initFilters();renderEvents();show("home");toast("🎉 Your event is live on FamilyTime!")};

/* ---------- SHARE & INSTALL (Android / iOS app) ---------- */
$("#shareBtn").onclick=async()=>{const data={title:"FamilyTime",text:"❤️ Plan a family outing in one app — shows (even ones not on BookMyShow), travel, stay & one UPI payment. Try FamilyTime:",url:location.href};
 if(navigator.share){try{await navigator.share(data)}catch{}}else{try{await navigator.clipboard.writeText(data.text+" "+data.url);toast("Link copied — send it to your friend 🔗")}catch{toast(data.url,6000)}}};
let deferredInstall=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("#installBtn").classList.remove("hidden")});
window.addEventListener("appinstalled",()=>{$("#installBtn").classList.add("hidden");toast("🎉 FamilyTime installed! Find it on your home screen")});
(function(){const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),standalone=window.matchMedia("(display-mode: standalone)").matches||navigator.standalone;
 if(ios&&!standalone)$("#installBtn").classList.remove("hidden")})();
$("#installBtn").onclick=async()=>{if(deferredInstall){deferredInstall.prompt();const r=await deferredInstall.userChoice;if(r.outcome==="accepted")toast("Installing FamilyTime… 📲");deferredInstall=null;$("#installBtn").classList.add("hidden")}
 else if(/iphone|ipad|ipod/i.test(navigator.userAgent))toast("On iPhone: tap Share ⬆️ in Safari, then 'Add to Home Screen' — FamilyTime becomes an app 📲",7000);
 else toast("To install: open your browser menu ⋮ and tap 'Install app / Add to Home screen' 📲",6000)};
if("serviceWorker" in navigator&&location.protocol.startsWith("http")){window.addEventListener("load",()=>navigator.serviceWorker.register("service-worker.js").catch(()=>{}))}

/* Visible calendar button on every date field (same look on all browsers/phones) */
function enhanceDates(scope=document){scope.querySelectorAll('input[type="date"]:not([data-cal])').forEach(inp=>{inp.dataset.cal="1";const w=document.createElement("span");w.className="date-wrap";inp.parentNode.insertBefore(w,inp);w.appendChild(inp);const b=document.createElement("button");b.type="button";b.className="cal-btn";b.textContent="📅";b.title="Tap to open calendar";b.setAttribute("aria-label","Open calendar to pick a date");b.onclick=e=>{e.preventDefault();e.stopPropagation();try{inp.showPicker()}catch{inp.focus();inp.click()}};w.appendChild(b)})}

/* init */
syncUserUI();initFilters();renderEvents();enhanceDates();

(()=>{
"use strict";
const el=id=>document.getElementById(id),params=new URLSearchParams(location.search),branch=params.get("branch"),lang=params.get("lang")||"en";
const words={
en:["Offline reception","Enable on this device","Sync now","Clear device","Offline entries are provisional. Other devices may use the last visit, or a card may be revoked before you reconnect. Sync before signing out. Clearing or signing out deletes unsynced entries.","Connect and enable this branch first.","Last sync","Expires","Queued","Scan card","Check","Camera","Confirm provisional entry","Deny","Unknown, expired or unverifiable card","Entry queued","Needs review","Mark reviewed","Connection required. Try again online.","Session expired. Reconnect to sync.","Photo match required · Days left","Camera unavailable. Use scanner input.","Clear device and discard unsynced entries?","Sync complete","Review or sync existing entries first.","Card changed or revoked","Access or visit conflict","Offline","Online","No eligible cards","Refresh device","Stop camera","Entry denied"],
am:["ከመስመር ውጭ መቀበያ","መሣሪያውን አንቃ","አመሳስል","መረጃ አጽዳ","መግቢያ ጊዜያዊ ነው። ካርድ ሊሰረዝ ወይም ቀሪ ጉብኝት ሊያልቅ ይችላል። ከመውጣት በፊት አመሳስል። ሲወጡ ያልተላከ መረጃ ይጠፋል።","መጀመሪያ መስመር ላይ ያንቁ","የመጨረሻ ማመሳሰል","ማብቂያ","በጥበቃ","ካርድ አንብብ","ፈትሽ","ካሜራ","ጊዜያዊ መግቢያ አረጋግጥ","ከልክል","የማይሰራ ካርድ","መግቢያ ተመዝግቧል","ምርመራ","ተመርምሯል","መስመር ያስፈልጋል","ጊዜው አልፏል","ፎቶ ያረጋግጡ · ቀሪ ቀናት","ካሜራ አይሰራም","መረጃ ይጥፋ?","ተመሳስሏል","መጀመሪያ ያመሳስሉ","ካርዱ ተሰርዟል","የመግቢያ ግጭት","ከመስመር ውጭ","መስመር ላይ","ብቁ ካርድ የለም","አድስ","ካሜራ ዝጋ","ተከልክሏል"],
om:["Simannaa interneetii malee","Meeshaa kana bani","Walsimsiisi","Meeshaa qulqulleessi","Seensi yeroo gabaabaa dha. Kaardiin haqamuu ykn daawwannaan dhumuu danda’a. Osoo hin ba’in walsimsiisi. Yeroo baatu galmeen hin ergamne ni bada.","Jalqaba interneetii irratti bani","Yeroo darbe","Xumura","Eegaa jira","Kaardii dubbisi","Ilaali","Kaameraa","Seensa yeroo mirkaneessi","Dhoorki","Kaardii dogoggoraa","Seensi galmaa’e","Ilaaluu barbaada","Ilaalame","Interneetii barbaachisa","Yeroon darbe","Suuraa mirkaneessi · Guyyoota hafan","Kaameraan hin jiru","Galmee haquu?","Walsime","Dura walsimsiisi","Kaardiin haqame","Seensi wal faallessa","Interneetii malee","Interneetii irra","Kaardiin hin jiru","Haaromsi","Kaameraa cufi","Dhoorkame"]
};
const t=words[lang]||words.en;
for(const [id,i] of Object.entries({title:0,setup:1,sync:2,clear:3,warning:4,check:10,camera:11,confirm:12,deny:13,reviewLabel:16,ack:17}))el(id).textContent=t[i];
el("code").placeholder=t[9];
const video=document.querySelector("video"),say=i=>el("message").textContent=t[i]||"",stamp=n=>new Date(n).toLocaleString("en-GB",{timeZone:"Africa/Addis_Ababa"});
let db,stream,selected,generation=0;
const encode=new TextEncoder(),channel=new BroadcastChannel("gym-desk");
function stop(){generation++;stream?.getTracks().forEach(x=>x.stop());stream=null;video.hidden=true;el("camera").textContent=t[11]}
function reset(){stop();selected=null;el("result").hidden=true;el("photo").removeAttribute("src");el("person").textContent="";el("code").value=""}
function transaction(mode,fn){
 return new Promise((resolve,reject)=>{
 const tx=db.transaction("session",mode),request=fn(tx.objectStore("session"));
 tx.oncomplete=()=>resolve(request.result);tx.onabort=tx.onerror=()=>reject(tx.error);
 });
}
async function read(){
 const rec=await transaction("readonly",s=>s.get(1));
 if(!rec)return {};
 const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:rec.iv},rec.key,rec.bytes);
 return {key:rec.key,data:JSON.parse(new TextDecoder().decode(plain))};
}
async function save(data,key){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const bytes=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,encode.encode(JSON.stringify(data)));
 await transaction("readwrite",s=>s.put({key,iv,bytes},1));
 if(data.queue.length)localStorage.setItem("gym-desk-pending","1");else localStorage.removeItem("gym-desk-pending");
 channel.postMessage("refresh");
}
const current=d=>d&&d.scope===branch&&Date.now()>=d.issued&&Date.now()<d.until&&Date.now()>=d.clock-5000;
function render(d){
 const ok=current(d);
 el("scanner").hidden=!ok;
 if(!ok)reset();
 el("status").textContent=(navigator.onLine?t[28]:t[27])+" · "+(d?.scope===branch?d.branch:t[5]);
 el("time").textContent=d?t[6]+" "+stamp(d.issued)+" · "+t[7]+" "+stamp(d.until):"";
 el("setup").textContent=d?t[30]:t[1];
 el("sync").disabled=!d||d.scope!==branch;
 el("queue").textContent=d?t[8]+" "+d.queue.length+" · "+t[16]+" "+d.issues.length:"";
 el("review").hidden=!d?.issues.length||d.scope!==branch;
 el("issues").replaceChildren();
 if(d?.scope===branch)for(const issue of d.issues){const p=document.createElement("p");p.textContent=stamp(issue.at)+" · "+issue.name+" · "+t[issue.reason];el("issues").append(p)}
 if(d&&!ok&&d.scope===branch)say(19);
}
function run(fn){return navigator.locks.request("gym-desk",async()=>{
 const {data:d,key}=await read();
 if(d&&!current({...d,scope:branch})&&d.items.length){d.items=[];d.until=0;await save(d,key)}
 await fn(d,key);
 }).catch(()=>{reset();el("scanner").hidden=true;say(18)})}
async function enroll(d){
 if(d&&(d.queue.length||d.issues.length)){say(24);return}
 if(!navigator.onLine||!branch){say(18);return}
 const device=d?.device||crypto.randomUUID();
 const r=await fetch("/api/reception/enroll",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({branch,device})});
 if(!r.ok)throw Error();
 const fresh={...await r.json(),scope:branch,clock:Date.now(),queue:[],issues:[]};
 const key=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
 await save(fresh,key);reset();render(fresh);say(fresh.items.length?23:29);
}
async function sync(d,key){
 if(!d||d.scope!==branch||!navigator.onLine)return;
 reset();
 while(d.queue.length){
 const {body,name}=d.queue[0];
 const r=await fetch("/api/reception",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
 if(!r.ok){
 if(![404,409].includes(r.status)){say(18);render(d);return}
 d.issues.push({name,at:body.offline.at,reason:r.status===404?25:26});
 d.items=d.items.filter(x=>x.grant.hash!==body.offline.grant.hash);
 }
 d.queue.shift();await save(d,key);
 }
 render(d);say(d.issues.length?16:23);
}
async function scan(token){
 reset();say(-1);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",encode.encode(token))),x=>x.toString(16).padStart(2,"0")).join("");
 await run(async d=>{
 const item=d?.items.find(x=>x.grant.hash===hash);
 if(!current(d)||!item||item.left===0||Date.now()>=item.grant.until){say(14);return}
 selected={token,hash,version:item.version??item.grant.base,issued:d.issued};
 el("photo").src="data:image/webp;base64,"+item.photo;el("person").textContent=item.name;
 el("days").textContent=t[20]+" "+(item.days||"—");el("result").hidden=false;
 });
}
el("scan").onsubmit=e=>{e.preventDefault();scan(el("code").value.trim())};
el("confirm").onclick=()=>{
 const s=selected;reset();if(!s)return;
 run(async(d,key)=>{
 const item=d?.items.find(x=>x.grant.hash===s.hash),at=Date.now();
 if(!current(d)||!item||s.issued!==d.issued||item.left===0||at>=item.grant.until||s.version!==(item.version??item.grant.base)){say(14);return}
 d.queue.push({name:item.name,body:{token:s.token,branch,version:s.version,request:crypto.randomUUID(),action:"confirm",offline:{grant:item.grant,signature:item.signature,at}}});
 item.version=s.version+1;if(item.left!==null)item.left--;d.clock=at;
 await save(d,key);render(d);say(15);el("code").focus();
 if(navigator.onLine)await sync(d,key);
 });
};
el("deny").onclick=()=>{reset();say(32)};
el("setup").onclick=()=>{reset();el("setup").disabled=true;el("message").textContent="…";run(enroll).finally(()=>{el("setup").disabled=false})};
el("sync").onclick=()=>{say(navigator.onLine?-1:18);run(sync)};
el("ack").onclick=()=>run(async(d,key)=>{d.issues=[];await save(d,key);render(d);say(-1)});
el("clear").onclick=()=>{if(confirm(t[22]))run(async()=>{await transaction("readwrite",s=>s.clear());localStorage.removeItem("gym-desk-pending");channel.postMessage("clear");render();say(-1)})};
el("camera").onclick=async()=>{
 if(stream)return stop();
 reset();const n=generation;
 try{
 const cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}}});
 if(n!==generation){cam.getTracks().forEach(x=>x.stop());return}
 stream=cam;video.hidden=false;video.srcObject=cam;await video.play();el("camera").textContent=t[31];
 const c=document.createElement("canvas"),ctx=c.getContext("2d",{willReadFrequently:true});
 function tick(){
 if(n!==generation)return;
 if(video.videoWidth){c.width=Math.min(video.videoWidth,800);c.height=Math.round(c.width*video.videoHeight/video.videoWidth);ctx.drawImage(video,0,0,c.width,c.height);const qr=window.jsQR(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height);if(qr)return scan(qr.data)}
 setTimeout(tick,200);
 }
 tick();
 }catch{stop();say(21)}
};
async function init(){
 el("setup").disabled=true;
 await navigator.serviceWorker.register("./sw.js");await navigator.serviceWorker.ready;
 db=await new Promise((resolve,reject)=>{const open=indexedDB.open("gym-desk",1);open.onupgradeneeded=()=>open.result.createObjectStore("session");open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error)});
 db.onversionchange=()=>{reset();db.close();location.reload()};
 channel.onmessage=e=>{reset();if(e.data==="clear"){render();say(-1)}else run(render)};
 window.onpagehide=reset;window.onpageshow=()=>run(render);
 window.ononline=()=>run(sync);window.onoffline=()=>run(render);
 await run(async(d,key)=>{render(d);if(d?.queue.length)await sync(d,key)});
 setInterval(()=>run(async(d,key)=>{render(d);if(d?.queue.length&&navigator.onLine)await sync(d,key)}),30000);
 el("setup").disabled=false;
}
init().catch(()=>say(18));
})();

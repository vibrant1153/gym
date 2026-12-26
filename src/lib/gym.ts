import { z } from "zod";

const text = z.string().trim().min(1).max(120);
const phone = z.string().transform(s=>s.replace(/[ ()-]/g,"").replace(/^0/,"+251")).pipe(z.string().regex(/^\+251[1-9]\d{8}$/));
const social = (domain:string) => z.string().trim().max(300).refine(value=>{
 if (!value) return true;
 try {
  const u=new URL(value);
  return u.protocol==="https:" && !u.username && !u.password && [domain,"www."+domain].includes(u.hostname);
 } catch {return false;}
});
const coordinate=(limit:number)=>z.string().trim().regex(/^-?\d+(\.\d+)?$/).max(22).refine(s=>Math.abs(Number(s))<=limit);
export const gymSchema=z.object({
 name:text, phone, color:z.string().regex(/^#[a-fA-F0-9]{6}$/),
 logo:z.string().max(400000).regex(/^data:image\/webp;base64,[a-zA-Z0-9+/]+=*$/),
 facebook:social("facebook.com"), instagram:social("instagram.com"), telegram:social("t.me"),
 branches:z.array(z.object({
  id:z.string().uuid(), name:text, phone, address:text, hours:text,
  lat:coordinate(90), lng:coordinate(180), active:z.boolean()
 })).min(1).max(50)
}).refine(g=>g.branches.some(b=>b.active) &&
 new Set(g.branches.map(b=>b.id)).size===g.branches.length &&
 new Set(g.branches.map(b=>b.name.toLowerCase())).size===g.branches.length);
export type Gym=z.infer<typeof gymSchema>;
export function newBranch(){
 return {id:crypto.randomUUID(),name:"",phone:"",address:"",hours:"",lat:"",lng:"",active:true};
}
export const labels={
 en:["Gym settings","Gym name","Public phone","Accent color","Logo","Branches","Branch name","Phone","Address","Opening hours","Latitude","Longitude","Active","Add branch","Save and publish","Saved","Check fields, unique names and active branches","Save failed. Please retry.","Directions","Remove draft","Invalid logo (PNG, JPEG or WebP up to 2 MB)","Setup required","Select branch"],
 am:["የጂም ቅንብሮች","የጂም ስም","የሕዝብ ስልክ","ቀለም","አርማ","ቅርንጫፎች","የቅርንጫፍ ስም","ስልክ","አድራሻ","የሥራ ሰዓት","ኬክሮስ","ኬንትሮስ","ንቁ","ቅርንጫፍ ጨምር","አስቀምጥና አትም","ተቀምጧል","መረጃውንና ቅርንጫፎቹን ያረጋግጡ","እንደገና ይሞክሩ","አቅጣጫ","አስወግድ","ትክክለኛ አርማ ይምረጡ (2 MB)","ቅንብሮችን ያሟሉ","ቅርንጫፍ ይምረጡ"],
 om:["Qindaa’ina jiimii","Maqaa jiimii","Bilbila uummataa","Halluu","Asxaa","Dameewwan","Maqaa damee","Bilbila","Teessoo","Sa’aatii hojii","Laatituudii","Longituudii","Banaa","Damee dabali","Olkaa’iitii maxxansi","Olkaa’ame","Odeeffannoo fi dameewwan mirkaneessi","Irra deebi’ii yaali","Kallattii","Haqi","Asxaa sirrii filadhu (2 MB)","Qindaa’ina xumuri","Damee filadhu"]
} as const;

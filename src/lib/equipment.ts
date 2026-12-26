import {z} from "zod";
import type {Locale} from "@/lib/i18n/types";

export const equipmentWords={
 en:["Equipment","Search equipment","Category","Muscle group","Branch","Availability","Available","Unavailable","All","Clear filters","Demo catalog · Sample photos and quantities","No matching equipment","Quantity","How to use","Watch tutorial","Related equipment","Add equipment","Edit","Name","Description","Photos","YouTube link","Show on website","Maintenance · staff only","Under maintenance","Archive","Restore","Save","Cancel","Saved","Check the fields and try again.","All branches","Archived","Select an item to edit","Use as template","Add a photo","Remove","Set cover","Published","Hidden","Main muscles","Ask a coach to demonstrate the setup before your first use.","No equipment published yet.","Save your gym profile before publishing equipment.","More details","Demo items","My equipment","Photo upload failed","Save your changes before leaving?","Move left","Move right","Safety","Additional muscles","Photo","Enter a YouTube video link.","Enter a name, category, main muscles, description and instructions in English, and add a photo.","Private notes","Show demo items","No results. Try another search."],
 am:["መሣሪያዎች","መሣሪያ ፈልግ","ምድብ","የጡንቻ ቡድን","ቅርንጫፍ","ተገኝነት","ይገኛል","አይገኝም","ሁሉም","ማጣሪያዎችን አጽዳ","ማሳያ · የናሙና ፎቶዎችና ብዛት","መሣሪያ አልተገኘም","ብዛት","አጠቃቀም","ቪዲዮ ይመልከቱ","ተዛማጅ መሣሪያዎች","መሣሪያ ጨምር","አርትዕ","ስም","መግለጫ","ፎቶዎች","የዩቲዩብ አገናኝ","በድረ ገጹ አሳይ","ጥገና · ለሠራተኞች ብቻ","በጥገና ላይ","አስቀምጥና ደብቅ","መልስ","አስቀምጥ","ተወው","ተቀምጧል","መረጃውን ያረጋግጡ","ሁሉም ቅርንጫፎች","የተደበቁ","መሣሪያ ይምረጡ","እንደ ናሙና ተጠቀም","ፎቶ ጨምር","አስወግድ","ዋና ፎቶ","የታተመ","የተደበቀ","ዋና ጡንቻዎች","ለመጀመሪያ ጊዜ ከመጠቀምዎ በፊት አሰልጣኝ ይጠይቁ።","ገና መሣሪያ አልታተመም።","መጀመሪያ የጂም መረጃውን ያስቀምጡ።","ዝርዝር","የናሙና መሣሪያዎች","የእኔ መሣሪያዎች","ፎቶው አልተጫነም","ለውጦችን አስቀምጥ?","ወደ ግራ","ወደ ቀኝ","ደህንነት","ተጨማሪ ጡንቻዎች","ፎቶ","የዩቲዩብ አገናኝ ያስገቡ።","የእንግሊዝኛ መረጃውን ይሙሉና ፎቶ ያክሉ።","የግል ማስታወሻ","ናሙናዎችን አሳይ","እንደገና ይፈልጉ።"],
 om:["Meeshaalee","Meeshaa barbaadi","Gosa","Garee maashaa","Damee","Argamuu","Ni argama","Hin argamu","Hunda","Calallii haqi","Fakkeenya · Suuraa fi baay’ina fakkeenyaa","Meeshaan hin argamne","Baay’ina","Akkaataa itti fayyadamaa","Viidiyoo ilaali","Meeshaalee walfakkaatan","Meeshaa dabali","Gulaali","Maqaa","Ibsa","Suuraalee","Geessituu YouTube","Marsariitii irratti agarsiisi","Suphaa · hojjettoota qofa","Suphaa irra jira","Kuusi","Deebisi","Olkaa’i","Dhiisi","Olkaa’ame","Odeeffannoo mirkaneessi","Dameewwan hunda","Kan kuufame","Meeshaa filadhu","Akka fakkeenyaatti fayyadami","Suuraa dabali","Haqi","Suuraa jalqabaa","Maxxanfame","Dhoksame","Maashaalee ijoo","Dura leenjisaa gaafadhu.","Meeshaan hin maxxanfamne.","Dura ibsa jiimii olkaa’i.","Bal’inaan","Fakkeenya","Meeshaalee koo","Suuraan hin fe’amne","Olkaa’i?","Gara bitaa","Gara mirgaa","Nageenya","Maashaalee dabalataa","Suuraa","Geessituu YouTube galchi.","Odeeffannoo Afaan Ingiliziitiin guuti, suuraa dabali.","Yaadannoo dhuunfaa","Fakkeenya agarsiisi","Irra deebi’ii barbaadi."]
} as const;
export const categories=["Cardio","Free weights","Strength machines","Cable machines","Benches","Racks","Functional training","Boxing","Mobility","Accessories"];
export function youtube(value:string){
 try{
 const u=new URL(value);
 if(u.protocol!=="https:"||u.username||u.password||u.port)return "";
 const id=u.hostname==="youtu.be"?u.pathname.slice(1):["youtube.com","www.youtube.com","m.youtube.com"].includes(u.hostname)?u.pathname==="/watch"?u.searchParams.get("v"):u.pathname.match(/^\/(?:shorts|embed)\/([\w-]+)$/)?.[1]:null;
 return id&&/^[\w-]{11}$/.test(id)?"https://www.youtube.com/watch?v="+id:"";
 }catch{return ""}
}
const short=z.string().trim().max(90),long=z.string().trim().max(1200);
const fields=z.object({name:short,description:long,instructions:long,muscles:short,secondary:short,safety:long});
export const itemSchema=z.object({
 slug:z.string().regex(/^[a-z0-9-]{1,80}$/),category:short.min(1),
 text:z.object({en:fields,am:fields,om:fields}),
 photos:z.array(z.string().regex(/^\/(?:images\/equipment\/[a-z0-9-]+|api\/photo\/[a-f0-9-]{36})\.webp$/)).min(1).max(6),
 quantity:z.number().int().min(0).max(9999),branch:z.union([z.literal(""),z.string().uuid()]),
 video:z.string().max(400).refine(v=>!v||!!youtube(v)).transform(youtube),
 available:z.boolean(),published:z.boolean(),archived:z.boolean(),maintenance:z.boolean(),notes:long
}).refine(x=>x.text.en.name&&x.text.en.description&&x.text.en.instructions&&x.text.en.muscles);
export const inventory=z.array(itemSchema).max(400).refine(a=>new Set(a.map(x=>x.slug)).size===a.length);
export type Item=z.infer<typeof itemSchema>;
export type PublicItem=Pick<Item,"slug"|"category"|"text"|"quantity"|"photos"|"branch"|"video"|"available">;
export function visibleItems(items:Item[],active:string[]):PublicItem[]{
 return items.filter(x=>x.published&&!x.archived&&(!x.branch||active.includes(x.branch))).map(x=>({
  slug:x.slug,category:x.category,text:x.text,quantity:x.quantity,photos:x.photos,branch:x.branch,video:x.video,
  available:x.available&&!x.maintenance&&x.quantity>0
 }));
}
export function localized(x:PublicItem,l:Locale){
 const fields={...x.text.en};
 for(const k of Object.keys(fields) as (keyof typeof fields)[])fields[k]=x.text[l][k]||fields[k];
 return fields;
}
export function blankItem():Item{
 const empty={name:"",description:"",muscles:"",secondary:"",instructions:"",safety:""};
 return {slug:crypto.randomUUID(),category:"",text:{en:{...empty},am:{...empty},om:{...empty}},photos:[],quantity:1,branch:"",video:"",available:true,published:false,archived:false,maintenance:false,notes:""};
}

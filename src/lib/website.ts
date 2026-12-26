import {z} from "zod";
import type {Locale} from "@/lib/i18n/types";
export const slugs=["about","trainers","gallery","location","contact","faq","announcements","promotions"] as const;
export const sections=["programs","coaching","hours"] as const;
export const copyKeys=["heroEyebrow","ctaPrimary","navPrograms","programsHeading","programsSubheading","pillarStrengthTitle","pillarStrengthBody","pillarCoachingTitle","pillarCoachingBody","pillarGroupTitle","pillarGroupBody","navCoaching","coachingHeading","coachingBody","coachingPoint1","coachingPoint2","coachingPoint3","navHours","hoursHeading","hoursSubheading","todayLabel","openWindowLabel","openWindowDetail","weeklyHoursLabel","weeklyHoursValue"] as const;
const title=z.string().trim().max(120);
const body=z.string().trim().max(2500);
const translation=z.object({title,body});
const texts=z.object({en:translation,am:translation,om:translation});
const date=z.union([z.literal(""),z.iso.date()]);
const image=z.string().regex(/^(?:\/(?:images\/gym|uploads\/media|api\/photo)\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp))?$/);
const block=z.object({id:z.string().min(1).max(80),texts,image,visible:z.boolean(),start:date,end:date})
.refine(b=>!b.start||!b.end||b.start<=b.end);
export const siteSchema=z.object({
 home:z.object({
  copy:z.object({en:z.partialRecord(z.enum(copyKeys),body),am:z.partialRecord(z.enum(copyKeys),body),om:z.partialRecord(z.enum(copyKeys),body)}),
  target:z.enum(["programs","coaching","hours","login",...slugs]),
  sections:z.array(z.object({id:z.enum(sections),visible:z.boolean()})).length(3).refine(a=>new Set(a.map(b=>b.id)).size===3)
 }),
 pages:z.array(z.object({slug:z.enum(slugs),visible:z.boolean(),texts,image,blocks:z.array(block).max(60)})).length(slugs.length).refine(a=>new Set(a.map(p=>p.slug)).size===slugs.length)
});
export type Site=z.infer<typeof siteSchema>;
export type SectionPage=Site["pages"][number];
export type Entry=SectionPage["blocks"][number];
export const local=(texts:Entry["texts"],lang:Locale)=>({
 title:texts[lang].title||texts.en.title,body:texts[lang].body||texts.en.body
});
export const words={
 en:["Website","Pages","Photos","Home","More","Save draft","Preview","Publish","Show page","Title","Description","Add item","Show","Remove","From","Through","Saved","Could not save","Choose a page","Published","No updates right now.","View directions","Branch","Button destination","Draft preview","Change photo","Section","No contact details yet.","Select a language","Publish all pages?","Enter a title and check the dates.","Back","Next","Move up","Move down","Edit","Close","Set up your gym and branches before publishing.","Photo description"],
 am:["ድረ ገጽ","ገጾች","ፎቶዎች","መነሻ","ተጨማሪ","ረቂቅ አስቀምጥ","ቅድመ እይታ","አትም","ገጹን አሳይ","ርዕስ","መግለጫ","ጨምር","አሳይ","አስወግድ","ከ","እስከ","ተቀምጧል","አልተቀመጠም","ገጽ ይምረጡ","ታትሟል","ለአሁን አዲስ መረጃ የለም።","አቅጣጫ","ቅርንጫፍ","የአዝራር መድረሻ","ረቂቅ","ፎቶ ቀይር","ክፍል","የመገናኛ መረጃ የለም።","ቋንቋ ይምረጡ","ሁሉንም ገጾች አትም?","ርዕስና ቀን ያረጋግጡ","ተመለስ","ቀጣይ","ወደ ላይ","ወደ ታች","አርትዕ","ዝጋ","መጀመሪያ የጂም መረጃ ያስገቡ።","የፎቶ መግለጫ"],
 om:["Marsariitii","Fuulota","Suuraalee","Jalqaba","Dabalata","Wixinee olkaa’i","Durargii","Maxxansi","Fuula agarsiisi","Mata duree","Ibsa","Dabali","Agarsiisi","Haqi","Irraa","Hanga","Olkaa’ame","Hin olkoofamne","Fuula filadhu","Maxxanfame","Odeeffannoon haaraan hin jiru.","Kallattii","Damee","Bakka geessuu","Wixinee","Suuraa jijjiiri","Kutaa","Odeeffannoon qunnamtii hin jiru.","Afaan filadhu","Fuulota hunda maxxansuu?","Mata duree fi guyyaa mirkaneessi","Duuba","Itti aanu","Ol","Gadi","Gulaali","Cufi","Dura jiimii fi damee qindeessi.","Ibsa suuraa"]
} as const;
export function tr(en="",am="",om="",body=""){
 return {en:{title:en,body},am:{title:am,body:""},om:{title:om,body:""}};
}
const names=[
 tr("About us","ስለ እኛ","Waa’ee keenya"),tr("Trainers","አሰልጣኞች","Leenjistoota"),tr("Gallery","ፎቶዎች","Suuraalee"),tr("Location","አድራሻ","Bakka"),tr("Contact","ያግኙን","Nu qunnamaa"),tr("FAQs","ተደጋጋሚ ጥያቄዎች","Gaaffilee"),tr("Announcements","ማስታወቂያዎች","Beeksisawwan"),tr("Promotions","ቅናሾች","Hir’isa gatii")
];
export const photos=["hero-interior","hero-coaching","hero-training","hero-group","login-studio"].map(s=>"/images/gym/"+s+".jpg");
export function newEntry():Entry{return {id:crypto.randomUUID(),texts:tr(),visible:true,image:"",start:"",end:""}}
export function defaultSite():Site{
 const site:Site={home:{copy:{en:{},am:{},om:{}},target:"programs",sections:sections.map(id=>({id,visible:true}))},pages:slugs.map((slug,i)=>({slug,visible:true,texts:structuredClone(names[i]!),image:photos[i%5]!,blocks:[]}))};
 const add=(i:number,title:string,body:string,image="")=>site.pages[i]!.blocks.push({...newEntry(),texts:tr(title,"","",body),image});
 add(0,"Training in Addis Ababa","Start with a tour of the training floor. Ask at reception about coaching and a routine that fits your week.",photos[3]);
 add(1,"Strength coaching","Ask at reception to meet a coach and plan your first session.",photos[2]);
 ["Training floor","Coaching","Strength","Group sessions","Studio"].forEach((name,i)=>add(2,name,"",photos[i]));
 add(5,"What should I bring?","Bring comfortable training clothes, clean shoes and a water bottle.");
 add(5,"Where can I find opening hours?","Choose Location and select the branch you want to visit.");
 return site;
}
export function visibleSite(site:Site,today:string):Site{
 return {...site,pages:site.pages.filter(p=>p.visible).map(p=>({...p,blocks:p.blocks.filter(b=>b.visible&&(!b.start||b.start<=today)&&(!b.end||b.end>=today))}))};
}
export function destination(site:Site){
 const target=site.home.target;
 if(site.home.sections.some(s=>s.id===target&&s.visible))return "#"+target;
 if(site.pages.some(p=>p.slug===target&&p.visible))return "/"+target;
 return "/login";
}

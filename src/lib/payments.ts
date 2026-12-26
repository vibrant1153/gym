import {z} from "zod";
import {purchase,remaining,type Plan} from "./plans";
import {getAddisCanonicalDate} from "./ethiopia/calendar";

export const cashInput=z.object({
 member:z.string().uuid(),branch:z.string().uuid(),plan:z.string().uuid(),
 santim:z.number().int().positive(),request:z.string().uuid(),version:z.number().int().nonnegative()
}).strict();
export type Input=z.infer<typeof cashInput>;
export type Payment=Input&{
 number:string;operator:string;name:string;code:string;location:string;
 paid:string;instant:string;method:"cash"|"transfer";provider?:string;reference?:string;balance:0;pass:ReturnType<typeof purchase>
};
export class Conflict extends Error{}
export function replay(history:Payment[],input:Input,operator:string){
 const prior=history.find(r=>r.request===input.request);
 if(prior&&prior.operator===operator&&prior.branch===input.branch&&prior.plan===input.plan&&prior.santim===input.santim&&prior.version===input.version&&prior.member===input.member)return prior;
 if(prior||input.version!==history.length)throw new Conflict();
}
export function makePayment(history:Payment[],input:Input,terms:Plan,who:{operator:string;name:string;code:string;location:string},now=new Date()):Payment{
 const old=replay(history,input,who.operator);
 if(old)return old;
 if(!terms.published||input.santim!==terms.santim||terms.id!==input.plan||(terms.branches.length&&!terms.branches.includes(input.branch)))throw new Conflict();
 const paid=getAddisCanonicalDate(now);
 const end=history.map(p=>p.pass.end??"").sort().at(-1);
 const pass=purchase(terms,paid,end||undefined);
 return {...input,...who,number:who.code+"-"+String(input.version+1).padStart(5,"0"),method:"cash",balance:0,paid,instant:now.toISOString(),pass};
}
export function summary(rows:Payment[],today=getAddisCanonicalDate()){
 const last=rows.at(-1);
 const end=rows.map(p=>p.pass.end??"").sort().at(-1);
 const days=end?remaining(end,today):0;
 const visits=rows.reduce((s,p)=>s+(p.pass.visits??0),0);
 return {last,end,days,visits,active:!!(days||visits)};
}
export const payWords={
 en:["Record cash","Amount (ETB)","Confirm cash received","Receipt","Paid","Starts","Expires","Balance","Operator","Print","Download PDF","Cash","Expired","Visits left","The amount must equal the plan price.","Payment changed. Reload the member and check history.","Payment could not be confirmed. Check history before retrying.","No expiry","Customer","Back","Saved"],
 am:["ጥሬ ገንዘብ መዝግብ","መጠን (ብር)","ገንዘብ መቀበሌን አረጋግጣለሁ","ደረሰኝ","የክፍያ ቀን","መጀመሪያ","ማብቂያ","ቀሪ ክፍያ","ተቀባይ","አትም","PDF አውርድ","ጥሬ ገንዘብ","ጊዜው አልፏል","ቀሪ ጉብኝቶች","ሙሉ የዕቅድ ዋጋ ያስገቡ።","ታሪኩን ያረጋግጡ።","ክፍያውን ከመድገምዎ በፊት ያረጋግጡ።","የማያበቃ","ደንበኛ","ተመለስ","ተቀምጧል"],
 om:["Kaffaltii galmeessi","Maallaqa (ETB)","Maallaqa fudhadheera","Nagahee","Guyyaa kaffaltii","Jalqaba","Xumura","Haftee","Fudhataa","Maxxansi","PDF buufadhu","Maallaqa callaa","Yeroon darbe","Daawwannaa hafan","Gatii guutuu galchi.","Seenaa kaffaltii ilaali.","Irra deebi’uun dura kaffaltii mirkaneessi.","Hin dhumu","Maamila","Deebi’i","Olkaa’ame"]
} as const;

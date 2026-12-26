import {createHash,createHmac,timingSafeEqual} from "node:crypto";
import {z} from "zod";
import {getAddisCanonicalDate} from "./ethiopia/calendar";
import type {Payment} from "./payments";
export const fingerprint=(value:string)=>createHash("sha256").update(value).digest("hex");
export const grant=z.object({device:z.string().uuid(),operator:z.string().uuid(),branch:z.string().uuid(),hash:z.string().length(64),issued:z.number().int(),until:z.number().int(),receipt:z.string(),base:z.number().int().nonnegative()});
export const event=z.object({grant,signature:z.string().length(64),at:z.number().int()});
export function sign(g:z.infer<typeof grant>){
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!key)throw Error();
 return createHmac("sha256",key).update("gym-offline-v1:"+JSON.stringify(grant.parse(g))).digest("hex");
}
export function valid(e:z.infer<typeof event>,operator:string,branch:string,token:string,now:number){
 const g=e.grant;
 return g.operator===operator&&g.branch===branch&&g.hash===fingerprint(token)&&e.at>=g.issued&&e.at<g.until&&e.at<=now+30000&&
 timingSafeEqual(Buffer.from(sign(g)),Buffer.from(e.signature,"ascii"));
}
export function cutoff(now:number,pass:Payment["pass"]){
 const today=getAddisCanonicalDate(new Date(now));
 const midnight=Date.parse(today+"T00:00:00+03:00")+86400000;
 const end=pass.terms.window?.[1];
 const closing=end?Date.parse(today+"T"+end+":00+03:00"):midnight;
 return Math.min(now+14400000,midnight,closing>now?closing:midnight);
}

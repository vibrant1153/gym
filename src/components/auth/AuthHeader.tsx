import {SiteHeader,type Navigation} from "@/components/landing/SiteHeader";
import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {loadPublicSite} from "@/lib/website-store";
import type {Site} from "@/lib/website";
import type {UserPreferences} from "@/lib/preferences";

export async function AuthHeader({initialPrefs,site,preview=false,role}:{
 initialPrefs:UserPreferences;site?:Site;preview?:boolean;role?:"admin"|"customer"|null;
}){
 const [source,identity]=await Promise.all([
  site??loadPublicSite(false).then(r=>r.site).catch(()=>null),
  role===undefined?getAuthenticatedIdentity():null
 ]);
 const navigation:Navigation={
  sections:source?.home.sections??[],
  copy:source?.home.copy??{en:{},am:{},om:{}},
  pages:source?.pages.map(({slug,texts})=>({slug,texts}))??[]
 };
 return <SiteHeader initialPrefs={initialPrefs} navigation={navigation} preview={preview} role={role??identity?.role}/>;
}

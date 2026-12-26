import type {Locale} from "./i18n/types";
import type {Plan} from "./plans";
export const copy={
 en:["Local preview · Sample prices only","Start from a sample","30 Days","3 Months","6 Months","Contact the gym for current prices.","Home","1 Year"],
 am:["የሙከራ እይታ · የምሳሌ ዋጋዎች","ከምሳሌ ይጀምሩ","30 ቀናት","3 ወር","6 ወር","ለዋጋ መረጃ ጂሙን ያነጋግሩ።","መነሻ","1 ዓመት"],
 om:["Agarsiisa · Gatii fakkeenyaa","Fakkeenya irraa jalqabi","Guyyaa 30","Ji’a 3","Ji’a 6","Gatii ammaa beekuuf jiimicha qunnamaa.","Fuula jalqabaa","Waggaa 1"]
} as const;
export function examples(l:Locale):Omit<Plan,"id">[]{
 const t=copy[l];
 const base={branches:[],daily:null,window:null,published:false};
 return [
  {...base,name:t[2],santim:180000,amount:30,unit:"days"},
  {...base,name:t[3],santim:480000,amount:3,unit:"months"},
  {...base,name:t[4],santim:850000,amount:6,unit:"months"},
  {...base,name:t[7],santim:1500000,amount:1,unit:"years"}
 ];
}

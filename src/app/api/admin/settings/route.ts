import sharp from "sharp";
import { getAuthenticatedIdentity } from "@/lib/auth/session";
import { gymSchema } from "@/lib/gym";
import { saveGym } from "@/lib/gym-store";

export async function POST(req:Request){
 const user=await getAuthenticatedIdentity();
 if(user?.role!=="admin") return new Response(null,{status:user?403:401});
 if(req.headers.get("origin") && !["http://","https://"].some(protocol=>req.headers.get("origin")===protocol+req.headers.get("host"))) return new Response(null,{status:403});
 if(!req.headers.get("content-type")?.startsWith("application/json") || Number(req.headers.get("content-length"))>500000) return new Response(null,{status:400});
 const parsed=gymSchema.safeParse(await req.json().catch(()=>null));
 if(!parsed.success) return new Response(null,{status:422});
 try {
  const image=sharp(Buffer.from(parsed.data.logo.split(",")[1]!,"base64"),{limitInputPixels:1024*1024});
  if((await image.metadata()).format!=="webp") throw Error();
  parsed.data.logo="data:image/webp;base64,"+(await image.resize(256,256,{fit:"inside",withoutEnlargement:true}).webp().toBuffer()).toString("base64");
 } catch {return new Response(null,{status:422});}
 try {await saveGym(parsed.data);return new Response(null,{status:204});}
 catch {return new Response(null,{status:503});}
}

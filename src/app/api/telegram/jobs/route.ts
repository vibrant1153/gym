import {configured,matches,runJobs} from "@/lib/telegram";
export const dynamic="force-dynamic";
export async function GET(req:Request){
 const auth=req.headers.get("authorization");
 if(!auth?.startsWith("Bearer ")||!matches(process.env.CRON_SECRET,auth.slice(7)))return new Response(null,{status:403});
 if(!configured())return new Response(null,{status:503});
 try{return Response.json(await runJobs(),{headers:{"Cache-Control":"no-store"}})}
 catch{return new Response(null,{status:503})}
}
export const POST=GET;

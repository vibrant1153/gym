import {configured,matches,receive} from "@/lib/telegram";
export async function POST(req:Request){
 if(!configured()||!matches(process.env.TELEGRAM_WEBHOOK_SECRET,req.headers.get("x-telegram-bot-api-secret-token")))return new Response(null,{status:403});
 const m=(await req.json().catch(()=>null))?.message;
 try{
 if(m?.chat?.type==="private"&&Number.isSafeInteger(m.chat.id)&&m.chat.id>0&&m.from?.id===m.chat.id&&typeof m.text==="string")await receive(m.chat.id,m.text);
 return Response.json({ok:true});
 }catch{return new Response(null,{status:503})}
}

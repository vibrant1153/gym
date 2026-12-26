// Run on a trusted server with an explicit action. Never print bot URLs or tokens.
const env=process.env;
const mode=process.argv[2];
async function main(){
 if(mode==="--send-test"){
 if(!/^\d+$/.test(env.TELEGRAM_TEST_CHAT_ID??""))throw Error();
 return bot("sendMessage",{chat_id:env.TELEGRAM_TEST_CHAT_ID,text:"Gym Telegram test. No member information included."});
 }
 const origin=new URL(env.TELEGRAM_SITE_URL);
 if(origin.protocol!=="https:"&&!(origin.protocol==="http:"&&origin.hostname==="127.0.0.1"))throw Error();
 if(mode==="--register"){
 if(origin.protocol!=="https:"||!env.TELEGRAM_WEBHOOK_SECRET)throw Error();
 return bot("setWebhook",{url:origin.origin+"/api/telegram/webhook",secret_token:env.TELEGRAM_WEBHOOK_SECRET,allowed_updates:["message"]});
 }
 if(mode!=="--jobs"||!env.CRON_SECRET)throw Error();
 const r=await fetch(origin.origin+"/api/telegram/jobs",{method:"POST",headers:{Authorization:"Bearer "+env.CRON_SECRET},redirect:"error",signal:AbortSignal.timeout(240000)});
 if(!r.ok)throw Error();
 const {delivered,failed}=await r.json();
 console.log({delivered,failed});
 if(failed)process.exitCode=1;
}
async function bot(method,body){
 if(!env.TELEGRAM_BOT_TOKEN)throw Error();
 const r=await fetch("https://api.telegram.org/bot"+env.TELEGRAM_BOT_TOKEN+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(15000)});
 if(!r.ok||!(await r.json()).ok)throw Error();
 console.log("Telegram request succeeded.");
}
main().catch(()=>{console.error("Telegram command failed. Check the action, server settings and connectivity.");process.exitCode=1});

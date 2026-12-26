export const templates={
 en:{welcome:"Welcome! Gym alerts are on. Send /stop to unsubscribe.",activation:"Your membership is active. {plan}",approval:"Your application was approved.",rejection:"Your application was declined. Contact reception.",renewal:"Your membership was renewed. {plan}",reminder:"Your membership expires in {days} day(s) on {date}.",expired:"Your membership expired on {date}.",application:"New application {code}. Open Members to review.",proof:"New transfer receipt for {code}. Open Transfers to review.",accepted:"Your transfer was approved.",declined:"Your transfer needs correction. Open your portal for the reason."},
 am:{welcome:"እንኳን ደህና መጡ። ለማቋረጥ /stop ይላኩ።",activation:"አባልነትዎ ተጀምሯል። {plan}",approval:"ማመልከቻዎ ጸድቋል።",rejection:"ማመልከቻዎ ውድቅ ሆኗል። ቢሮ ያነጋግሩ።",renewal:"አባልነትዎ ታድሷል። {plan}",reminder:"አባልነትዎ በ{days} ቀናት ውስጥ ያበቃል። {date}",expired:"አባልነትዎ በ{date} አብቅቷል።",application:"አዲስ ማመልከቻ {code}።",proof:"አዲስ ደረሰኝ {code}።",accepted:"ክፍያዎ ጸድቋል።",declined:"ደረሰኝዎን ያስተካክሉ።"},
 om:{welcome:"Baga nagaan dhuftan. Dhaabuuf /stop ergaa.",activation:"Miseensummaan jalqabe. {plan}",approval:"Gaaffiin keessan ragga’e.",rejection:"Gaaffiin keessan kufe. Waajjira qunnamaa.",renewal:"Miseensummaan haaromfame. {plan}",reminder:"Miseensummaan guyyaa {days} booda {date} irratti dhuma.",expired:"Miseensummaan {date} irratti dhume.",application:"Gaaffii haaraa {code}.",proof:"Nagahee haaraa {code}.",accepted:"Kaffaltiin ragga’e.",declined:"Nagahee sirreessaa."}
};
export type Kind=keyof typeof templates.en;
export const languages=["en","am","om"] as const;
export type Language=typeof languages[number];
export const copy={
 en:["Telegram","Connect Telegram","Disconnect","Message settings","Reminder hour · Addis Ababa (24h)","Save","Open Telegram and press Start within 10 minutes","Create invitation","Connected","I agree to receive Telegram alerts","Bot setup required","Try again","Reminder days before expiry","Saved","Give this private link only to the verified member","Check connection","Stopped"],
 am:["ቴሌግራም","ቴሌግራም አገናኝ","አቋርጥ","የመልዕክት ቅንብር","የማስታወሻ ሰዓት · አዲስ አበባ","አስቀምጥ","በ10 ደቂቃ ውስጥ Start ይጫኑ","ግብዣ ፍጠር","ተገናኝቷል","ማሳወቂያ ለመቀበል እስማማለሁ","ቦት ያዋቅሩ","ደግመው ይሞክሩ","ቀሪ ቀናት","ተቀምጧል","ለተረጋገጠ አባል ብቻ ያጋሩ","አረጋግጥ","ተቋርጧል"],
 om:["Telegram","Telegram walqabsiisi","Addaan kuti","Ergaawwan","Sa’aatii yaadachiisaa · Finfinnee","Olkaa’i","Daqiiqaa 10 keessatti Start tuqi","Afferraa uumi","Walqabate","Ergaa fudhachuuf nan waliigala","Bot qindeessi","Irra deebi’i","Guyyoota hafan","Olkaa’ame","Miseensa mirkanaa’e qofaaf kenni","Mirkaneessi","Dhaabbate"]
} as const;

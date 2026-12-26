export type Ticket={id:string;member:string;name:string;code:string;kind:"feedback"|"complaint";message:string;at:string;assisted:boolean;branch:string;branchId:string;status:"unread"|"read"|"resolved"};
export const feedbackWords={
 en:"Feedback|Complaint|Whole gym|Message|Send privately|Sent to gym management.|Could not save. Please retry.|Recorded by staff|Unread|Read|Resolved|Mark as read|Resolve|All|No messages here|Refresh|Could not load messages.|Only gym management can read this. Your name is included.|Location|Type|Status|Please wait a minute before sending again.".split("|"),
 am:"አስተያየት|ቅሬታ|ሁሉም ቅርንጫፎች|መልዕክት|በግል ላክ|ለአስተዳደሩ ተልኳል።|አልተቀመጠም። እንደገና ይሞክሩ።|በሰራተኛ የተመዘገበ|ያልተነበበ|የተነበበ|የተፈታ|እንደተነበበ ምልክት አድርግ|ተፈቷል|ሁሉም|መልዕክት የለም|አድስ|መልዕክቶች አልተጫኑም።|ስምዎ ይካተታል። የጂሙ አስተዳደር ብቻ ያነበዋል።|ቦታ|ዓይነት|ሁኔታ|እባክዎ አንድ ደቂቃ ይጠብቁ።".split("|"),
 om:"Yaada|Komii|Jiimii guutuu|Ergaa|Dhuunfaan ergi|Bulchiinsaaf ergameera.|Hin milkoofne. Irra deebiʼi.|Hojjetaan galmeesse|Hin dubbifamne|Dubbifame|Furame|Akka dubbifametti mallatteessi|Furi|Hunda|Ergaan hin jiru|Haaromsi|Ergaa argachuu hin dandeenye.|Maqaan kee ni dabalama. Bulchiinsi jiimii qofti dubbisa.|Bakka|Gosa|Haala|Daqiiqaa tokko eegi.".split("|")
};

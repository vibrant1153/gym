import {createClient} from "@supabase/supabase-js";
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY);
const name="gym-settings";
const buckets=await db.storage.listBuckets();
if(buckets.error)throw Error(buckets.error.message);
const bucket=buckets.data.find(b=>b.name===name);
if(bucket?.public)throw Error("Settings storage must be private");
if(!bucket){
 const result=await db.storage.createBucket(name,{public:false,fileSizeLimit:500000,allowedMimeTypes:["application/json"]});
 if(result.error)throw Error(result.error.message);
}
console.log("Private settings bucket ready");
const photos=buckets.data.find(b=>b.name==="gym-photos");
if(photos?.public)throw Error("Photo storage must be private");
if(!photos){
 const result=await db.storage.createBucket("gym-photos",{public:false,fileSizeLimit:5242880,allowedMimeTypes:["image/webp"]});
 if(result.error)throw Error(result.error.message);
}
console.log("Private photo bucket ready");

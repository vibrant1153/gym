import crypto from "node:crypto";
import sharp from "sharp";
import {createSupabaseAdminClient} from "@/lib/supabase/admin";
import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedIdentity } from "@/lib/auth/session";
import { detectSafeImageExtension } from "@/lib/media/gallery";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const headers = { "Cache-Control": "private, no-store" };
  const identity = await getAuthenticatedIdentity();
  if (!identity) {
    return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401, headers });
  }
  if (identity.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Admin role required." }, { status: 403, headers });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Multipart form data required." }, { status: 400, headers });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "Image file is required." }, { status: 400, headers });
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Image size must be between 1 byte and 5 MB." },
      { status: 400, headers },
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = detectSafeImageExtension(bytes);
  if (!ext) {
    return NextResponse.json(
      { ok: false, error: "Only valid PNG, JPEG, or WebP images are permitted." },
      { status: 400, headers },
    );
  }

  const filename=crypto.randomUUID()+".webp";
  let data:Buffer;
  try{
    data=await sharp(bytes,{limitInputPixels:32000000}).rotate().resize(2200,2200,{fit:"inside",withoutEnlargement:true}).webp({quality:86}).toBuffer();
  }catch{return NextResponse.json({error:"Invalid image."},{status:422})}
  const result=await createSupabaseAdminClient().storage.from("gym-photos").upload(filename,data,{contentType:"image/webp"});
  if(result.error)return NextResponse.json({error:"Upload unavailable."},{status:503});
  return NextResponse.json({ok:true,imageUrl:"/api/photo/"+filename},{status:201,headers});
}

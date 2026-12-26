import {catalog} from "@/lib/equipment-store";
export const dynamic="force-dynamic";
export async function GET(){
 return Response.json(await catalog(),{headers:{"Cache-Control":"no-store"}});
}

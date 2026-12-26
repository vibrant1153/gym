import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {expect,it} from "vitest";
import {inventory,visibleItems,youtube} from "../../src/lib/equipment";
import {demoItems} from "../../src/lib/equipment-demo";

it("provides 24 distinct equipment templates and images",()=>{
 const items=inventory.parse(demoItems());
 expect(items).toHaveLength(24);
 expect(new Set(items.map(x=>createHash("sha256").update(readFileSync("public"+x.photos[0])).digest("hex"))).size).toBe(24);
 expect(inventory.safeParse([...items,items[0]]).success).toBe(false);
});
it("keeps drafts, archives, inactive branches and service notes private",()=>{
 const item={...demoItems()[0]!,published:true,maintenance:true,notes:"private"};
 const result=visibleItems([item,{...item,published:false},{...item,archived:true},{...item,branch:"closed"}],[]);
 expect(result).toHaveLength(1);
 expect(result[0]!.available).toBe(false);
 expect(result[0]).not.toHaveProperty("maintenance");
 expect(result[0]).not.toHaveProperty("notes");
});
it("allows only YouTube video URLs",()=>{
 expect(youtube("https://youtu.be/abcdefghijk")).toBe("https://www.youtube.com/watch?v=abcdefghijk");
 expect(youtube("https://youtube.com.example.org/watch?v=abcdefghijk")).toBe("");
});

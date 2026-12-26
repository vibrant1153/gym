import {it,expect} from "vitest";
import sharp from "sharp";
import {imageData,referenceKey,proofParts} from "../../src/lib/transfer-store";
it("normalizes provider, Telebirr number and reference while separating accounts",()=>{
 const key=referenceKey("Telebirr","0911111111","AB123");
 expect(referenceKey("telebirr","+251 911 111 111"," ab 123 ")).toBe(key);
 expect(referenceKey("CBE","0911111111","AB123")).not.toBe(key);
 expect(referenceKey("Telebirr","0911111112","AB123")).not.toBe(key);
});
it("re-encodes receipts and rejects disguised or oversized images",async()=>{
 const png=new Uint8Array(await sharp({create:{width:40,height:40,channels:3,background:"white"}}).png().toBuffer());
 expect(await imageData(new File([png],"test.png",{type:"image/png"}))).toMatch(/^data:image\/webp/);
 for(const file of [new File([png],"test.jpg",{type:"image/jpeg"}),new File(["text"],"scan.png",{type:"image/png"}),new File([new Uint8Array(4194305)],"test.png",{type:"image/png"})])
 await expect(imageData(file)).rejects.toThrow();
});
it("preserves multiple large receipt images within storage limits",()=>{
 const images=["A".repeat(650000),"B".repeat(610000),"C".repeat(520000)];
 const parts=proofParts(images);
 expect(parts.every(p=>Buffer.byteLength(JSON.stringify(p))<500000)).toBe(true);
 expect(JSON.parse(parts.join(""))).toEqual(images);
});

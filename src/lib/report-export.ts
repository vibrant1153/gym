import {zipSync,strToU8} from "fflate";
export type Rows=(string|number)[][];
const xml=(s:string)=>s.replace(/[\u0000-\u001f]/gu," ").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
export function excel(rows:Rows){
 const ns="http://schemas.openxmlformats.org/";
 const rel=ns+"officeDocument/2006/relationships";
 const main=ns+"spreadsheetml/2006/main";
 const relationship=(type:string,path:string)=>strToU8(`<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${type}" Target="${path}"/></Relationships>`);
 return zipSync({
 "[Content_Types].xml":strToU8(`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`),
 "_rels/.rels":relationship("officeDocument","xl/workbook.xml"),
 "xl/workbook.xml":strToU8(`<workbook xmlns="${main}" xmlns:r="${rel}"><sheets><sheet name="Report" sheetId="1" r:id="rId1"/></sheets></workbook>`),
 "xl/_rels/workbook.xml.rels":relationship("worksheet","worksheets/sheet1.xml"),
 "xl/worksheets/sheet1.xml":strToU8(`<worksheet xmlns="${main}"><cols><col min="1" max="1" width="42" customWidth="1"/><col min="2" max="25" width="19" customWidth="1"/></cols><sheetData>${rows.map(row=>"<row>"+row.map(v=>typeof v==="number"?"<c><v>"+v+"</v></c>":'<c t="inlineStr"><is><t>'+xml(v)+'</t></is></c>').join("")+"</row>").join("")}</sheetData></worksheet>`)
 });
}
// Browser text rendering keeps Ethiopic glyphs in the PDF without external fonts.
export async function pdf(rows:Rows){
 const {PDFDocument}=await import("pdf-lib");
 const doc=await PDFDocument.create();
 await document.fonts.ready;
 const canvas=document.createElement("canvas");
 canvas.width=1684;canvas.height=1190;
 const ctx=canvas.getContext("2d")!;
 for(let i=0;i<rows.length;i+=25){
 ctx.fillStyle="white";ctx.fillRect(0,0,1684,1190);
 rows.slice(i,i+25).forEach((row,n)=>{
 const y=50+n*43;
 const title=row.length===1;
 ctx.fillStyle=title?"#133629":n%2?"#eef5f1":"#fff";
 ctx.fillRect(40,y,1600,43);
 ctx.fillStyle=title?"white":"#14231c";ctx.font=(title?"bold ":"")+"23px sans-serif";
 const width=1150/(row.length-1);
 row.forEach((v,j)=>ctx.fillText(String(v),j?500+(j-1)*width:54,y+30,title?1560:j?width-6:430));
 });
 ctx.fillText(String(i/25+1),1590,1162);
 const img=await doc.embedJpg(canvas.toDataURL("image/jpeg",0.94));
 doc.addPage([842,595]).drawImage(img,{x:0,y:0,width:842,height:595});
 }
 return doc.save();
}

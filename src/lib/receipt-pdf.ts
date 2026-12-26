// Embed the browser-shaped receipt at print resolution on one A4 page.
export function receiptPdf(canvas:HTMLCanvasElement){
 const bytes=Uint8Array.from(atob(canvas.toDataURL("image/jpeg",0.97).split(",")[1]!),c=>c.charCodeAt(0));
 const enc=new TextEncoder(),parts:BlobPart[]=[],offsets:number[]=[];
 let size=0;
 function write(text:string){const b=enc.encode(text);parts.push(b);size+=b.byteLength}
 function object(text:string){offsets.push(size);write(offsets.length+" 0 obj\n"+text)}
 write("%PDF-1.4\n");
 object("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
 object("<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
 object("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /R 4 0 R >> >> /Contents 5 0 R >>\nendobj\n");
 object("<< /Type /XObject /Subtype /Image /Width "+canvas.width+" /Height "+canvas.height+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+bytes.length+" >>\nstream\n");
 parts.push(bytes);size+=bytes.length;write("\nendstream\nendobj\n");
 const draw="q 595 0 0 842 0 0 cm /R Do Q\n";
 object("<< /Length "+draw.length+" >>\nstream\n"+draw+"endstream\nendobj\n");
 const xref=size;
 write("xref\n0 6\n0000000000 65535 f \n"+offsets.map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
 return new Blob(parts,{type:"application/pdf"});
}

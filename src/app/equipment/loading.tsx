export default function EquipmentLoading(){
 return <div role="status" aria-busy="true" className="site-container grid grid-cols-2 gap-6 py-8 motion-safe:animate-pulse lg:grid-cols-4">
 <div className="col-span-full h-56 rounded-lg bg-[var(--surface-alt)]"/>
 <div className="col-span-full h-14 rounded-lg bg-[var(--surface)]"/>
 {Array.from({length:8},(_,i)=><div key={i} className="space-y-4"><div className="aspect-[1.13] rounded-lg bg-[var(--surface-alt)]"/><div className="h-5 w-3/4 rounded bg-[var(--surface-alt)]"/></div>)}
 </div>
}

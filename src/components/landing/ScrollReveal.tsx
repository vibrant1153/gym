import type {ReactNode} from "react";
export function ScrollReveal({children,className}:{children:ReactNode;className?:string}){
 return className?<div className={className}>{children}</div>:<>{children}</>;
}

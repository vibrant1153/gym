"use client";
import {createContext,useContext} from "react";
import type { Gym } from "@/lib/gym";
const Context=createContext<Gym|null>(null);
export const useGym=()=>useContext(Context);
export function GymProvider({gym,children}:{gym:Gym|null;children:React.ReactNode}){
 return <Context.Provider value={gym}>{children}</Context.Provider>
}

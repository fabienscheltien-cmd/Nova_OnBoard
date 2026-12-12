import { createContext, useContext, useState, type ReactNode } from 'react';
const ProgressContext = createContext<{completed:string[]; toggle:(id:string)=>void}>({completed:[],toggle:()=>{}});
export function ProgressProvider({children}:{children:ReactNode}) { const [completed,setCompleted]=useState<string[]>([]); return <ProgressContext.Provider value={{completed,toggle:(id)=>setCompleted(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id])}}>{children}</ProgressContext.Provider>; }
export const useProgress = ()=>useContext(ProgressContext);

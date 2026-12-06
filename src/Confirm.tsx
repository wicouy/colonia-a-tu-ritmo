import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
// In-page confirmation shown where the button was: large text and buttons, no browser alert.
export default function ConfirmButton({children,question,yes,no='No, cancelar',onConfirm,disabled}:{children:ReactNode;question:string;yes:string;no?:string;onConfirm:()=>void;disabled?:boolean}){
 const [asking,setAsking]=useState(false),id=useId();
 const box=useRef<HTMLParagraphElement>(null),panel=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),wasAsking=useRef(false);
 useEffect(()=>{if(asking){box.current?.focus({preventScroll:true});panel.current?.scrollIntoView({block:'nearest'});}else if(wasAsking.current)trigger.current?.focus();wasAsking.current=asking;},[asking]);
 if(!asking)return <button ref={trigger} className="secondary" disabled={disabled} onClick={()=>setAsking(true)}>{children}</button>;
 return <div ref={panel} className="confirm" role="group" aria-labelledby={id}>
  <p id={id} ref={box} tabIndex={-1}>{question}</p>
  <button className="primary" onClick={()=>{setAsking(false);onConfirm();}}>{yes}</button>
  <button className="secondary" onClick={()=>setAsking(false)}>{no}</button>
 </div>;
}

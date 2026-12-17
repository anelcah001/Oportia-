import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpenCheck, Plus, Save } from "lucide-react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Textarea } from "../components/Textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/Select";
import { Badge } from "../components/Badge";
import { supabase } from "../helpers/supabase";
import { toast } from "../helpers/toast";
import styles from "./news.module.css";

type Opportunity={id:string;title:string;organization:string;verification_status:string;status:string};
type Guide={id:string;opportunity_id:string;title:string;content:string;step_number:number};
export default function AdminGuidesPage(){
  const session=supabase.getSession();
  const {data:profiles=[],isLoading:profileLoading}=useQuery<any[]>({queryKey:["guide-admin-profile"],queryFn:()=>supabase.getProfile(),enabled:!!session?.access_token});
  const isAdmin=profiles[0]?.role==="admin";
  const {data:opportunities=[],isLoading:opLoading}=useQuery<Opportunity[]>({queryKey:["admin-guide-opportunities"],queryFn:()=>supabase.getAdminOpportunityOptions(),enabled:isAdmin});
  const [opportunityId,setOpportunityId]=useState("");
  const {data:guides=[],refetch}=useQuery<Guide[]>({queryKey:["admin-guides",opportunityId],queryFn:()=>supabase.getAdminGuides(opportunityId),enabled:isAdmin&&!!opportunityId});
  const [editingId,setEditingId]=useState("");const [title,setTitle]=useState("");const [content,setContent]=useState("");const [step,setStep]=useState("1");const [busy,setBusy]=useState(false);
  useEffect(()=>{if(!opportunityId&&opportunities.length)setOpportunityId(opportunities[0].id);},[opportunities,opportunityId]);
  function edit(item:Guide){setEditingId(item.id);setTitle(item.title);setContent(item.content);setStep(String(item.step_number));}
  function reset(){setEditingId("");setTitle("");setContent("");setStep(String(guides.length+1));}
  async function save(){if(!opportunityId||!title.trim()||!content.trim()){toast.error("Choose an opportunity and complete the step title and instructions.");return;}const number=Math.max(1,Math.min(50,Number(step)||1));setBusy(true);try{if(editingId)await supabase.updateApplicationGuide(editingId,title.trim(),content.trim(),number);else await supabase.createApplicationGuide(opportunityId,title.trim(),content.trim(),number);toast("Application guidance saved.");reset();await refetch();}catch(e){toast.error((e as Error).message);}finally{setBusy(false);}}
  if(!session?.access_token)return <main className={styles.page}><section className={styles.emptyState}><h1>Administrator sign-in required</h1><Button onClick={()=>window.location.assign("/sign-in")}>Sign in</Button></section></main>;
  if(profileLoading)return <main className={styles.page}><p className={styles.empty}>Checking access…</p></main>;
  if(!isAdmin)return <main className={styles.page}><section className={styles.emptyState}><h1>Administrator access only</h1><Button onClick={()=>window.location.assign("/")}>Return to Oportia</Button></section></main>;
  const current=opportunities.find(item=>item.id===opportunityId);
  return <main className={styles.page}><header className={styles.header}><a href="/admin" className={styles.back}><ArrowLeft size={16}/> Admin dashboard</a><a href="/" className={styles.brand}>oportia<span>.</span></a><Badge variant="success">Admin</Badge></header><section className={styles.hero}><span className={styles.kicker}>APPLICATION SUPPORT</span><h1>Practical application guides.</h1><p>Write clear, opportunity-specific steps that help applicants understand what to prepare and what to do next.</p></section><section className={styles.content}><div className={styles.grid}><div className={styles.card}><div className={styles.cardBody}><span className={styles.meta}><BookOpenCheck size={14}/> SELECT LISTING</span><h2>Choose an opportunity</h2>{opLoading?<p className={styles.empty}>Loading listings…</p>:<Select value={opportunityId} onValueChange={value=>{setOpportunityId(value);reset();}}><SelectTrigger><SelectValue placeholder="Select an opportunity"/></SelectTrigger><SelectContent>{opportunities.map(item=><SelectItem key={item.id} value={item.id}>{item.title} — {item.organization}</SelectItem>)}</SelectContent></Select>}<p className={styles.meta}>{current?`${current.verification_status} · ${current.status}`:"Select a listing to manage its guidance."}</p><div style={{marginTop:24,borderTop:"1px solid var(--border)",paddingTop:20}}><span className={styles.meta}>{editingId?"EDIT EXISTING STEP":"ADD A STEP"}</span><h2>{editingId?"Update guidance":"New guidance step"}</h2><label>Step title</label><Input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Prepare your academic documents"/><label>Instructions</label><Textarea rows={6} value={content} onChange={e=>setContent(e.target.value)} placeholder="Explain the action clearly. Separate Oportia guidance from the provider's official requirements."/><label>Step number</label><Input type="number" value={step} onChange={e=>setStep(e.target.value)} placeholder="1"/><div style={{display:"flex",gap:8,marginTop:15,flexWrap:"wrap"}}><Button disabled={busy||!opportunityId} onClick={save}><Save size={14}/>{busy?"Saving…":"Save step"}</Button><Button variant="outline" disabled={busy} onClick={()=>{reset();}}> <Plus size={14}/> New step</Button></div></div></div></div><div className={styles.card}><div className={styles.cardBody}><span className={styles.meta}>CURRENT GUIDE</span><h2>{guides.length} steps</h2>{guides.length===0?<p className={styles.empty}>No custom guide yet. Add the first step. The public opportunity page will continue showing its general preparation checklist until you add tailored guidance.</p>:guides.map(item=><button key={item.id} onClick={()=>edit(item)} style={{display:"block",width:"100%",textAlign:"left",padding:"14px 0",border:0,borderBottom:"1px solid var(--border)",background:"transparent",color:"var(--foreground)",cursor:"pointer"}}><strong>{item.step_number}. {item.title}</strong><span style={{display:"block",fontSize:12,color:"var(--muted-foreground)",marginTop:5}}>{item.content.slice(0,150)}{item.content.length>150?"…":""}</span></button>)}</div></div></div></section></main>;
}

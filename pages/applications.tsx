import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, CalendarCheck, CheckCircle2, ClipboardList, FileText, MapPin, Trash2 } from "lucide-react";
import { Button } from "../components/Button";
import { Textarea } from "../components/Textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/Select";
import { supabase } from "../helpers/supabase";
import { formatDisplayDate } from "../helpers/formatDate";
import { toast } from "../helpers/toast";
import styles from "./applications.module.css";

const statuses=["interested","preparing","applied","interview","accepted","rejected"];
const labels:Record<string,string>={interested:"Interested",preparing:"Preparing",applied:"Applied",interview:"Interview",accepted:"Accepted",rejected:"Not selected"};

export default function ApplicationsPage(){
  const session=supabase.getSession();
  const {data:rows=[],isLoading,refetch}=useQuery<any[]>({queryKey:["my-applications"],queryFn:()=>supabase.getApplications(),enabled:!!session?.access_token});
  const [busy,setBusy]=useState("");
  const [notesDraft,setNotesDraft]=useState<Record<string,string>>({});
  async function change(id:string,status:string){
    setBusy(id);
    try{await supabase.updateApplication(id,session.user.id,{application_status:status,...(status==="applied"?{applied_at:new Date().toISOString()}: {})});toast("Application status updated");await refetch();}
    catch(e){toast.error((e as Error).message);}finally{setBusy("");}
  }
  async function saveNotes(row:any){
    setBusy(row.id);
    try{await supabase.updateApplication(row.id,session.user.id,{notes:notesDraft[row.id]??row.notes??null});toast("Your application notes were saved");await refetch();}
    catch(e){toast.error((e as Error).message);}finally{setBusy("");}
  }
  async function remove(row:any){
    if(!window.confirm("Remove this opportunity from your application tracker?"))return;
    setBusy(row.id);
    try{await supabase.deleteApplication(row.id,session.user.id);toast("Removed from your tracker");await refetch();}
    catch(e){toast.error((e as Error).message);}finally{setBusy("");}
  }
  if(!session?.access_token)return <main className={styles.page}><a className={styles.back} href="/"><ArrowLeft size={16}/> Discovery</a><section className={styles.empty}><ClipboardList size={34}/><h1>Your application tracker</h1><p>Sign in to keep your application progress and private notes in one place.</p><Button onClick={()=>window.location.assign("/sign-in")}>Sign in</Button></section></main>;
  const counts=statuses.reduce((acc,status)=>({...acc,[status]:rows.filter(row=>row.application_status===status).length}),{} as Record<string,number>);
  return <main className={styles.page}>
    <header><a className={styles.back} href="/"><ArrowLeft size={16}/> Discovery</a><span className={styles.brand}>oportia<span>.</span></span></header>
    <div className={styles.heading}><span className={styles.kicker}>YOUR NEXT STEPS</span><h1>Application tracker</h1><p>One place to organise opportunities, record your progress and remember what to do next.</p></div>
    <section className={styles.summary}><div><strong>{rows.length}</strong><span>Tracked</span></div><div><strong>{counts.preparing||0}</strong><span>Preparing</span></div><div><strong>{counts.applied||0}</strong><span>Submitted</span></div><div><strong>{counts.interview||0}</strong><span>Interviews</span></div></section>
    {isLoading?<p className={styles.muted}>Loading your applications…</p>:rows.length===0?<section className={styles.empty}><ClipboardList size={34}/><h2>Your journey starts with one opportunity.</h2><p>Open a verified opportunity and choose “Track this opportunity”. It will appear here, where you can update its status and add private notes.</p><Button onClick={()=>window.location.assign("/")}>Discover opportunities</Button></section>:<div className={styles.list}>{rows.map(row=>{const item=row.opportunities;if(!item)return null;return <article className={styles.item} key={row.id}>
      <div className={styles.cardTop}><span className={styles.status}><CheckCircle2 size={13}/>{labels[row.application_status]||row.application_status}</span><button className={styles.remove} disabled={busy===row.id} onClick={()=>remove(row)} aria-label="Remove from tracker"><Trash2 size={15}/></button></div>
      <a className={styles.itemTitle} href={`/opportunity/${item.slug||item.id}`}>{item.title}<ArrowUpRight size={15}/></a><p className={styles.org}>{item.organization}</p>
      <div className={styles.meta}><span><MapPin size={14}/>{item.is_remote?"Remote":item.location||item.country||"Location not listed"}</span><span><CalendarCheck size={14}/>{formatDisplayDate(item.application_deadline)||"No deadline listed"}</span>{row.applied_at&&<span>Submitted {formatDisplayDate(row.applied_at)}</span>}</div>
      <div className={styles.progress}><label>Current stage</label><Select value={row.application_status||"interested"} onValueChange={(value)=>change(row.id,value)} disabled={busy===row.id}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{statuses.map(status=><SelectItem key={status} value={status}>{labels[status]}</SelectItem>)}</SelectContent></Select></div>
      <div className={styles.notes}><label htmlFor={`notes-${row.id}`}><FileText size={14}/> Your private notes</label><Textarea id={`notes-${row.id}`} rows={3} value={notesDraft[row.id]??row.notes??""} onChange={e=>setNotesDraft(current=>({...current,[row.id]:e.target.value}))} placeholder="Record documents to prepare, people to contact, questions, or follow-up dates…"/><Button size="sm" variant="outline" disabled={busy===row.id||(notesDraft[row.id]??row.notes??"")===(row.notes??"")} onClick={()=>saveNotes(row)}>{busy===row.id?"Saving…":"Save notes"}</Button></div>
    </article>})}</div>}
  </main>;
}

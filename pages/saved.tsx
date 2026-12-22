import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, BookmarkX, CalendarDays, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "../components/Button";
import { supabase } from "../helpers/supabase";
import { isPubliclyVerifiedOpportunity } from "../helpers/publication";
import { matchOpportunity } from "../helpers/matching";
import { formatDisplayDate } from "../helpers/formatDate";
import { Badge } from "../components/Badge";
import { toast } from "../helpers/toast";
import styles from "./member.module.css";

export default function SavedPage(){
  const session=supabase.getSession();
  const {data:rows=[],isLoading,refetch}=useQuery<any[]>({queryKey:["saved-opportunities"],queryFn:()=>supabase.getSaved(),enabled:!!session?.access_token});
  const {data:profiles=[]}=useQuery<any[]>({queryKey:["saved-page-profile"],queryFn:()=>supabase.getProfile(),enabled:!!session?.access_token});
  const profile=profiles[0];
  async function remove(id:string){
    try{await supabase.removeSaved(id,session.user.id);toast("Removed from saved opportunities");await refetch();}
    catch(e){toast.error((e as Error).message);}
  }
  if(!session?.access_token)return <main className={styles.page}><a className={styles.back} href="/"><ArrowLeft size={16}/> Discovery</a><section className={styles.center}><BookmarkX size={32}/><h1>Your saved opportunities.</h1><p>Sign in to keep your shortlist in one place.</p><Button onClick={()=>window.location.assign("/sign-in")}>Sign in</Button></section></main>;
  return <main className={styles.page}>
    <header><a className={styles.back} href="/"><ArrowLeft size={16}/> Discovery</a><span className={styles.brand}>oportia<span>.</span></span></header>
    <div className={styles.heading}><span className={styles.kicker}>YOUR SHORTLIST</span><h1>Saved opportunities</h1><p>Keep the possibilities you want to come back to.</p></div>
    {isLoading?<p className={styles.muted}>Loading your saved list...</p>:rows.length===0?<section className={styles.center}><BookmarkX size={32}/><h2>Nothing saved yet.</h2><p>Explore verified opportunities and save the ones worth pursuing.</p><Button onClick={()=>window.location.assign("/")}>Explore opportunities</Button></section>:
      <div className={styles.list}>{rows.map((row)=>{
        const item=row.opportunities;
        if(!item)return null;
        const match=profile?matchOpportunity(profile,item):null;
        return <article className={styles.item} key={row.id}>
          {isPubliclyVerifiedOpportunity(item)?<Badge variant="success"><ShieldCheck size={13}/> Verified listing</Badge>:<Badge variant="warning"><ShieldCheck size={13}/> No longer publicly available</Badge>}
          <a className={styles.itemTitle} href={`/opportunity/${item.slug||item.id}`}>{item.title}</a>
          <p>{item.organization}</p>
          <div className={styles.meta}><span><MapPin size={14}/>{item.is_remote?"Remote":item.location||item.country||"Location not listed"}</span><span><CalendarDays size={14}/>{formatDisplayDate(item.application_deadline)||"No deadline listed"}</span></div>
          {match&&<div className={styles.matchInsight}><div className={styles.matchTitle}><Sparkles size={15}/><strong>{match.label}</strong><span>Personalised relevance</span></div><ul>{match.reasons.slice(0,2).map((reason,index)=><li key={index}>{reason}</li>)}</ul><small>Guidance only — confirm eligibility, deadlines and requirements with the official provider.</small></div>}
          <div className={styles.actions}><a href={`/opportunity/${item.slug||item.id}`}>View details <ArrowUpRight size={14}/></a><button onClick={()=>remove(item.id)}>Remove <BookmarkX size={14}/></button></div>
        </article>;
      })}</div>}
  </main>;
}

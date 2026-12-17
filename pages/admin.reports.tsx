import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Flag, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "../components/Button";
import { Badge } from "../components/Badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/Select";
import { supabase } from "../helpers/supabase";
import { toast } from "../helpers/toast";
import styles from "./admin.reports.module.css";

type Report = { id:string; opportunity_id:string; report_reason:string; details:string|null; report_status:string; created_at:string; opportunities?:{title:string;organization:string;status:string;verification_status:string}|null };

export default function AdminReportsPage(){
  const session=supabase.getSession();
  const {data:profiles=[],isLoading:profileLoading}=useQuery<any[]>({queryKey:["admin-report-profile"],queryFn:()=>supabase.getProfile(),enabled:!!session?.access_token});
  const isAdmin=profiles[0]?.role==="admin";
  const {data:reports=[],isLoading,isError,refetch}=useQuery<Report[]>({queryKey:["admin-opportunity-reports"],queryFn:()=>supabase.getAdminReports(),enabled:isAdmin});
  const [filter,setFilter]=useState("pending");
  const [busy,setBusy]=useState("");
  async function update(report:Report,status:"reviewed"|"resolved"|"dismissed"){
    setBusy(report.id);
    try{await supabase.updateReportStatus(report.id,status);toast(`Report marked ${status}.`);await refetch();}
    catch(e){toast.error((e as Error).message);}
    finally{setBusy("");}
  }
  const visible=reports.filter(report=>filter==="all"||report.report_status===filter);
  if(!session?.access_token)return <main className={styles.page}><a href="/admin" className={styles.back}><ArrowLeft size={16}/> Admin</a><section className={styles.state}><ShieldCheck size={30}/><h1>Administrator sign-in required</h1><Button onClick={()=>window.location.assign("/sign-in")}>Sign in</Button></section></main>;
  if(profileLoading)return <main className={styles.page}><p>Checking administrator access…</p></main>;
  if(!isAdmin)return <main className={styles.page}><a href="/" className={styles.back}>Back to Oportia</a><section className={styles.state}><h1>Administrator access only</h1><p>Your account has not been changed.</p></section></main>;
  return <main className={styles.page}>
    <header className={styles.header}><a href="/admin" className={styles.back}><ArrowLeft size={16}/> Admin dashboard</a><Badge variant="success"><ShieldCheck size={12}/> Admin</Badge></header>
    <section className={styles.hero}><div><span className={styles.kicker}>TRUST & SAFETY</span><h1>Opportunity reports</h1><p>Review concerns submitted by signed-in users and record the outcome.</p></div><Button variant="outline" onClick={()=>refetch()} disabled={isLoading}><RefreshCw size={15}/> Refresh</Button></section>
    <section className={styles.summary}><div><span>Total reports</span><strong>{reports.length}</strong></div><div><span>Pending</span><strong>{reports.filter(r=>r.report_status==="pending").length}</strong></div><div><span>Resolved</span><strong>{reports.filter(r=>r.report_status==="resolved").length}</strong></div></section>
    <div className={styles.toolbar}><label htmlFor="report-filter">Show reports</label><Select value={filter} onValueChange={setFilter}><SelectTrigger id="report-filter"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="pending">Pending</SelectItem><SelectItem value="reviewed">Reviewed</SelectItem><SelectItem value="resolved">Resolved</SelectItem><SelectItem value="dismissed">Dismissed</SelectItem><SelectItem value="all">All reports</SelectItem></SelectContent></Select></div>
    {isLoading?<p className={styles.state}>Loading reports…</p>:isError?<p className={styles.state}>Could not load reports. Check your admin access and try again.</p>:visible.length===0?<section className={styles.state}><Flag size={28}/><h2>No reports in this view</h2><p>New user reports will appear here for administrator review.</p></section>:<section className={styles.list}>{visible.map(report=><article className={styles.card} key={report.id}><div className={styles.cardTop}><Badge variant={report.report_status==="pending"?"warning":"secondary"}>{report.report_status}</Badge><time>{new Date(report.created_at).toLocaleString()}</time></div><h2>{report.opportunities?.title||"Opportunity no longer available"}</h2><p className={styles.org}>{report.opportunities?.organization||"Unknown organisation"}</p><p><b>Reason:</b> {report.report_reason}</p>{report.details&&<p className={styles.details}>{report.details}</p>}<p className={styles.meta}>Listing status: {report.opportunities?.verification_status||"unknown"} · {report.opportunities?.status||"unknown"}</p><div className={styles.actions}>{report.report_status!=="reviewed"&&<Button size="sm" variant="outline" disabled={!!busy} onClick={()=>update(report,"reviewed")}>Mark reviewed</Button>}{report.report_status!=="resolved"&&<Button size="sm" disabled={!!busy} onClick={()=>update(report,"resolved")}>Resolve</Button>}{report.report_status!=="dismissed"&&<Button size="sm" variant="ghost" disabled={!!busy} onClick={()=>update(report,"dismissed")}>Dismiss</Button>}</div></article>)}</section>}
  </main>;
}

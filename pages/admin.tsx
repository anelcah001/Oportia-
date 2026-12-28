import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, AlertTriangle, CheckCircle2, Copy, ExternalLink, Filter, LockKeyhole, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Badge } from "../components/Badge";
import { supabase } from "../helpers/supabase";
import { canonicalUrlKey } from "../helpers/urlIdentity";
import { safePublicHttpsUrl } from "../helpers/safeUrl";
import { isDeadlinePassed } from "../helpers/deadline";
import { formatDisplayDate } from "../helpers/formatDate";
import { toast } from "../helpers/toast";
import { postDiscover } from "../endpoints/discover_POST.schema";
import { postEnrich, EnrichmentResult } from "../endpoints/enrich_POST.schema";
import styles from "./admin.module.css";

type Opportunity = { id:string; title:string; organization:string; description:string|null; opportunity_type:string|null; country:string|null; location:string|null; eligibility:string|null; benefits:string|null; application_url:string|null; application_deadline:string|null; source_url:string|null; source_id:string|null; eligible_countries:string[]|null; funding_details:string|null; application_requirements:string|null; created_at:string; canonical_url:string|null };
type Source = { id:string; name:string; url:string; feed_url:string|null; source_type:string|null; collection_method:string|null; active:boolean; last_checked_at:string|null; categories:string[]|null };
type QueueFilter = "all" | "incomplete" | "expired" | "duplicates" | "no-deadline" | "no-link" | "no-eligibility" | "no-requirements" | "no-description" | "no-benefits";

function sourceCheckLabel(value:string|null){
  if(!value)return "No successful check recorded";
  const date=new Date(value);
  if(Number.isNaN(date.getTime()))return "Last-check time unavailable";
  const age=Date.now()-date.getTime();
  if(age<0)return "Last successful check: just now";
  if(age<60*60*1000)return `Last successful check: ${Math.max(1,Math.floor(age/60000))} min ago`;
  if(age<24*60*60*1000)return `Last successful check: ${Math.floor(age/3600000)} hr ago`;
  return `Last successful check: ${Math.floor(age/86400000)} days ago`;
}
function sourceNeedsAttention(value:string|null){
  if(!value)return true;
  const time=new Date(value).getTime();
  return !Number.isFinite(time)||Date.now()-time>7*24*60*60*1000;
}

export default function AdminPage(){
  const session=supabase.getSession();
  const {data:profiles=[],isLoading:profileLoading}=useQuery<any[]>({queryKey:["admin-profile"],queryFn:()=>supabase.getProfile(),enabled:!!session?.access_token});
  const profile=profiles[0];
  const isAdmin=profile?.role==="admin";
  const {data:items=[],isLoading, isError, error,refetch}=useQuery<Opportunity[]>({queryKey:["admin-review-queue"],queryFn:()=>supabase.getAdminOpportunities(),enabled:isAdmin,staleTime:0});
  const {data:sources=[]}=useQuery<Source[]>({queryKey:["admin-sources"],queryFn:()=>supabase.getAdminSources(),enabled:isAdmin});
  const {data:qualityRows=[]}=useQuery<any[]>({queryKey:["admin-quality-health"],queryFn:()=>supabase.getAdminQualityQueue(),enabled:isAdmin,staleTime:30000});
  const {data:sourceHealth=[]}=useQuery<any[]>({queryKey:["admin-source-health"],queryFn:()=>supabase.getAdminSourceHealth(),enabled:isAdmin,staleTime:30000});
  const qualitySummary=useMemo(()=>({records:qualityRows.length,expired:qualityRows.filter(row=>row.deadline_passed).length,reviewReady:qualityRows.filter(row=>row.content_ready_for_human_review).length,missingEligibility:qualityRows.filter(row=>row.quality_flags?.includes("missing_eligibility")).length,missingRequirements:qualityRows.filter(row=>row.quality_flags?.includes("missing_requirements")).length}),[qualityRows]);
  const sourceSummary=useMemo(()=>({neverChecked:sourceHealth.filter(row=>row.operations_status==="never_checked").length,stale:sourceHealth.filter(row=>row.operations_status==="stale").length,active:sourceHealth.filter(row=>row.operations_status!=="inactive").length}),[sourceHealth]);
  const [selected,setSelected]=useState("");
  const [evidence,setEvidence]=useState("");
  const [notes,setNotes]=useState("");
  const [search,setSearch]=useState("");
  const [queueFilter,setQueueFilter]=useState<QueueFilter>("all");
  const [checks,setChecks]=useState({source:false,deadline:false,eligibility:false,requirements:false});
  const [busy,setBusy]=useState("");
  const [importing,setImporting]=useState("");
  const [reliefWebAppname,setReliefWebAppname]=useState("");
  const [savingReliefWeb,setSavingReliefWeb]=useState(false);
  const [editing,setEditing]=useState({organization:"",opportunity_type:"",description:"",application_url:"",eligibility:"",application_requirements:"",benefits:"",eligible_countries:""});
  const [savingDetails,setSavingDetails]=useState(false);
  const [manualSaving,setManualSaving]=useState(false);
  const [manualOpen,setManualOpen]=useState(true);
  const [manual,setManual]=useState({title:"",organization:"",opportunity_type:"Scholarship",source_url:"",application_url:"",description:"",country:"",location:"",application_deadline:"",eligibility:"",application_requirements:"",benefits:""});
  const [enriching,setEnriching]=useState(false);
  const [suggestions,setSuggestions]=useState<EnrichmentResult|null>(null);
  const current=items.find(item=>item.id===selected)||items[0];
  const intelligence=useMemo(()=>{
    const duplicateKeys=new Map<string,number>();
    const urlKeys=new Map<string,number>();
    items.forEach(item=>{const key=`${(item.title||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim()}|${(item.organization||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim()}`;if(key.length>4)duplicateKeys.set(key,(duplicateKeys.get(key)||0)+1);});
    items.forEach(item=>{const key=canonicalUrlKey(item.canonical_url||item.source_url||item.application_url||"");if(key)urlKeys.set(key,(urlKeys.get(key)||0)+1);});
    return items.map(item=>{
      const expired=isDeadlinePassed(item.application_deadline);
      const duplicateKey=`${(item.title||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim()}|${(item.organization||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim()}`;
      const urlKey=canonicalUrlKey(item.canonical_url||item.source_url||item.application_url||"");
      const duplicate=(duplicateKeys.get(duplicateKey)||0)>1||(!!urlKey&&(urlKeys.get(urlKey)||0)>1);
      const missing=[];
      if(!item.application_url||!/^https:\/\//i.test(item.application_url))missing.push("application link");
      if(!item.eligibility)missing.push("eligibility");
      if(!item.application_requirements)missing.push("requirements");
      if(!item.description)missing.push("description");
      if(!item.benefits&&!item.funding_details)missing.push("benefits / funding");
      if(!item.application_deadline)missing.push("deadline / confirm no deadline");
      const score=(expired?5:0)+(missing.length*2)+(duplicate?3:0);
      return {item,expired,duplicate,missing,score};
    }).sort((a,b)=>b.score-a.score);
  },[items]);
  const filtered=useMemo(()=>intelligence.filter(row=>{
    const matchesSearch=`${row.item.title} ${row.item.organization} ${row.item.country||""}`.toLowerCase().includes(search.toLowerCase());
    const matchesFilter=queueFilter==="all"||(queueFilter==="incomplete"&&row.missing.length>0)||(queueFilter==="expired"&&row.expired)||(queueFilter==="duplicates"&&row.duplicate)||(queueFilter==="no-deadline"&&!row.item.application_deadline)||(queueFilter==="no-link"&&(!row.item.application_url||!/^https:\/\//i.test(row.item.application_url)))||(queueFilter==="no-eligibility"&&!row.item.eligibility)||(queueFilter==="no-requirements"&&!row.item.application_requirements)||(queueFilter==="no-description"&&!row.item.description)||(queueFilter==="no-benefits"&&!row.item.benefits&&!row.item.funding_details);
    return matchesSearch&&matchesFilter;
  }),[intelligence,search,queueFilter]);
  const feedSources=sources.filter(source=>source.active&&!!source.feed_url);
  const neverChecked=feedSources.filter(source=>!source.last_checked_at).length;
  const staleSources=feedSources.filter(source=>source.last_checked_at&&sourceNeedsAttention(source.last_checked_at)).length;
  useEffect(()=>{if(current)setEditing({organization:current.organization||"",opportunity_type:current.opportunity_type||"",description:current.description||"",application_url:current.application_url||"",eligibility:current.eligibility||"",application_requirements:current.application_requirements||"",benefits:current.benefits||"",eligible_countries:(current.eligible_countries||[]).join(", ")});},[current?.id]);
  function choose(item:Opportunity){setSelected(item.id);setEvidence(item.source_url||item.canonical_url||"");setNotes("");setChecks({source:false,deadline:false,eligibility:false,requirements:false});setEditing({organization:item.organization||"",opportunity_type:item.opportunity_type||"",description:item.description||"",application_url:item.application_url||"",eligibility:item.eligibility||"",application_requirements:item.application_requirements||"",benefits:item.benefits||"",eligible_countries:(item.eligible_countries||[]).join(", ")});}
  async function saveDetails(){if(!current)return;setSavingDetails(true);try{await supabase.updateAdminOpportunity(current.id,{organization:editing.organization.trim(),opportunity_type:editing.opportunity_type.trim()||"Opportunity",description:editing.description.trim()||null,application_url:editing.application_url.trim()||null,eligibility:editing.eligibility.trim()||null,application_requirements:editing.application_requirements.trim()||null,benefits:editing.benefits.trim()||null,eligible_countries:editing.eligible_countries.split(",").map(v=>v.trim()).filter(Boolean)});toast("Opportunity details saved. It remains pending and private.");await refetch();}catch(e){toast.error((e as Error).message);}finally{setSavingDetails(false);}}
  async function createManualDraft(event:import("react").FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!session?.user?.id)return;
    if(!safePublicHttpsUrl(manual.source_url.trim())){toast.error("Enter the official opportunity page using a valid public HTTPS URL.");return;}
    if(manual.application_url.trim()&&!safePublicHttpsUrl(manual.application_url.trim())){toast.error("The application URL must be a valid public HTTPS URL.");return;}
    setManualSaving(true);
    try{
      await supabase.createAdminOpportunity({
        title:manual.title.trim(),organization:manual.organization.trim(),description:manual.description.trim(),
        opportunity_type:manual.opportunity_type.trim()||"Opportunity",country:manual.country.trim()||null,
        location:manual.location.trim()||null,eligibility:manual.eligibility.trim()||null,
        application_requirements:manual.application_requirements.trim()||null,benefits:manual.benefits.trim()||null,
        application_url:manual.application_url.trim()||null,
        application_deadline:manual.application_deadline?new Date(manual.application_deadline+"T23:59:59.000Z").toISOString():null,
        source_url:manual.source_url.trim(),created_by:session.user.id
      });
      setManual({title:"",organization:"",opportunity_type:"Scholarship",source_url:"",application_url:"",description:"",country:"",location:"",application_deadline:"",eligibility:"",application_requirements:"",benefits:""});
      toast("Private draft created. It has not been verified or published.");
      await refetch();
    }catch(error){toast.error((error as Error).message);}finally{setManualSaving(false);}
  }
  async function analyzeOfficialPage(){if(!current||!session?.access_token)return;setEnriching(true);setSuggestions(null);try{const result=await postEnrich({opportunityId:current.id},{headers:{Authorization:"Bearer "+session.access_token}});setSuggestions(result);toast("Official page analysis complete. Review suggestions before using them.");}catch(e){toast.error((e as Error).message);}finally{setEnriching(false);}}
  function applySuggestions(){if(!suggestions)return;setEditing(old=>({...old,organization:old.organization||suggestions.organization||"",description:old.description||suggestions.description||"",eligibility:old.eligibility||suggestions.eligibility||"",benefits:old.benefits||suggestions.benefits||"",application_requirements:old.application_requirements||suggestions.requirements||""}));toast("Suggestions copied into the editor. Check them before saving.");}
  async function approve(){if(!current||!session?.user?.id)return;if(!editing.organization.trim()||!editing.description.trim()||!editing.eligibility.trim()||!editing.application_requirements.trim()){toast.error("Complete the organisation, description, eligibility and requirements before publishing.");return;}if(!safePublicHttpsUrl(evidence.trim())||!safePublicHttpsUrl(editing.application_url.trim())){toast.error("Use valid public HTTPS links for both the official evidence and application page.");return;}setBusy(current.id);try{await supabase.updateAdminOpportunity(current.id,{organization:editing.organization.trim(),opportunity_type:editing.opportunity_type.trim()||"Opportunity",description:editing.description.trim(),application_url:editing.application_url.trim(),eligibility:editing.eligibility.trim()||null,application_requirements:editing.application_requirements.trim()||null,benefits:editing.benefits.trim()||null,eligible_countries:editing.eligible_countries.split(",").map(v=>v.trim()).filter(Boolean)});await supabase.approveOpportunity(current.id,evidence,checks,notes);toast("Verified and published. It is now eligible for public discovery.");setSelected("");setEvidence("");setNotes("");setChecks({source:false,deadline:false,eligibility:false,requirements:false});await refetch();}catch(e){toast.error((e as Error).message);}finally{setBusy("");}}
  async function reject(){if(!current||!session?.user?.id)return;if(!window.confirm("Reject this opportunity and archive it from the review queue?"))return;setBusy(current.id);try{await supabase.rejectOpportunity(current.id,evidence,notes);toast("Opportunity rejected and archived.");setSelected("");await refetch();}catch(e){toast.error((e as Error).message);}finally{setBusy("");}}
  async function discover(source:Source){if(!session?.access_token)return;setImporting(source.id);try{const result=await postDiscover({sourceId:source.id},{headers:{Authorization:`Bearer ${session.access_token}`}});toast(result.message);await refetch();}catch(e){toast.error((e as Error).message);}finally{setImporting("");}}
  async function discoverAll(){if(!session?.access_token||importing)return;const targets=feedSources.filter(source=>source.active);if(!targets.length){toast("No active feed sources are configured.");return;}setImporting("all");let next=0;let completed=0;let inserted=0;let skipped=0;let invalid=0;let expired=0;const failures:string[]=[];const worker=async()=>{while(next<targets.length){const source=targets[next++];try{const result=await postDiscover({sourceId:source.id},{headers:{Authorization:`Bearer ${session.access_token}`}});completed++;inserted+=result.inserted||0;skipped+=result.skipped||0;invalid+=result.invalid||0;expired+=result.expired||0;}catch(error){failures.push(`${source.name}: ${(error as Error).message}`);}}};try{await Promise.all(Array.from({length:Math.min(3,targets.length)},()=>worker()));await refetch();const summary=`Checked ${completed}/${targets.length} sources · ${inserted} new drafts · ${skipped} duplicates · ${expired} expired · ${invalid} invalid`;if(failures.length){toast.error(`${summary}. ${failures.length} source(s) failed: ${failures.slice(0,2).join("; ")}`);}else{toast(`Discovery complete. ${summary}. Nothing was published.`);}}finally{setImporting("");}}
  async function configureReliefWeb(source:Source){const appname=reliefWebAppname.trim();if(!appname)return;setSavingReliefWeb(true);try{await supabase.updateSourceFeedUrl(source.id,`https://api.reliefweb.int/v2/jobs?appname=${encodeURIComponent(appname)}`);setReliefWebAppname("");toast("ReliefWeb API source configured. Run discovery to import private drafts.");await refetch();}catch(e){toast.error((e as Error).message);}finally{setSavingReliefWeb(false);}}
  if(!session?.access_token)return <main className={styles.page}><a href="/" className={styles.back}><ArrowLeft size={16}/> Back to Oportia</a><section className={styles.gate}><LockKeyhole size={30}/><h1>Administrator sign-in required</h1><p>Sign in with the Oportia administrator account to review and publish opportunities.</p><Button onClick={()=>window.location.assign("/sign-in")}>Sign in</Button></section></main>;
  if(profileLoading)return <main className={styles.page}><p className={styles.muted}>Checking administrator access…</p></main>;
  if(!isAdmin)return <main className={styles.page}><a href="/" className={styles.back}><ArrowLeft size={16}/> Back to Oportia</a><section className={styles.gate}><LockKeyhole size={30}/><h1>Administrator access only</h1><p>This signed-in account does not have the Oportia admin role. Your account and data have not been changed.</p>{session?.user?.email&&<p className={styles.editorHint}>Currently signed in as: <strong>{session.user.email.replace(/^(.{2}).*(@.*)$/,"$1•••$2")}</strong></p>}<p className={styles.editorHint}>To open the administrator workspace, sign out and sign in with the original Oportia administrator account.</p><Button variant="outline" onClick={async()=>{try{await supabase.signOut();}finally{window.location.assign("/sign-in");}}}>Sign out and switch account</Button></section></main>;
  return <main className={styles.page}>
    <header className={styles.header}><a href="/" className={styles.back}><ArrowLeft size={16}/> Oportia</a><span className={styles.brand}>oportia<span>.</span></span><a href="/admin/provider-submissions" style={{fontSize:12,color:"var(--primary)",fontWeight:700,textDecoration:"none"}}>Provider review</a><a href="/admin/reports" style={{fontSize:12,color:"var(--primary)",fontWeight:700,textDecoration:"none"}}>User reports</a><a href="/admin/news" style={{fontSize:12,color:"var(--primary)",fontWeight:700,textDecoration:"none"}}>Newsroom editor</a><a href="/admin/guides" style={{fontSize:12,color:"var(--primary)",fontWeight:700,textDecoration:"none"}}>Application guides</a><Badge variant="success"><ShieldCheck size={12}/> Admin</Badge></header>
    <section className={styles.hero}><div><span className={styles.kicker}>TRUST & QUALITY CONTROL</span><h1>Review opportunities.</h1><p>Check the original source and key application details before a listing becomes public.</p></div><div style={{display:"flex",gap:10,flexWrap:"wrap",justifyContent:"flex-end"}}><Button onClick={discoverAll} disabled={!!importing}>{importing==="all"?"Checking active feeds…":"Discover new opportunities"}<RefreshCw size={15}/></Button><Button variant="outline" onClick={()=>refetch()} disabled={isLoading}><RefreshCw size={15}/> Refresh queue</Button></div></section>
    <section className={styles.stats}><article><span>Awaiting review</span><strong>{items.length}{items.length===5000?"+":""}</strong><small>Pending records loaded</small></article><article><span>Needs data</span><strong>{intelligence.filter(row=>row.missing.length>0).length}</strong><small>Missing key information</small></article><article><span>Expired / duplicate flags</span><strong>{intelligence.filter(row=>row.expired||row.duplicate).length}</strong><small>Requires human checking</small></article></section>
    <section className={styles.sources} aria-label="Operational quality overview"><div><span className={styles.kicker}>OPERATIONAL INTELLIGENCE</span><h2>Catalogue quality & source health</h2><p className={styles.editorHint}>Live read-only indicators from protected administrator views. These checks never publish or alter listings.</p></div><div className={styles.stats}><article><span>Records assessed</span><strong>{qualitySummary.records}</strong><small>Unpublished and review records</small></article><article><span>Expired deadlines</span><strong>{qualitySummary.expired}</strong><small>Require current-source review</small></article><article><span>Ready for human review</span><strong>{qualitySummary.reviewReady}</strong><small>Content completeness only</small></article><article><span>Missing eligibility</span><strong>{qualitySummary.missingEligibility}</strong><small>Must be confirmed from source</small></article><article><span>Missing requirements</span><strong>{qualitySummary.missingRequirements}</strong><small>Must be confirmed from source</small></article><article><span>Sources never checked</span><strong>{sourceSummary.neverChecked}</strong><small>Source activity needs attention</small></article><article><span>Stale sources</span><strong>{sourceSummary.stale}</strong><small>Older than 7 days</small></article><article><span>Configured source records</span><strong>{sourceHealth.length}</strong><small>{sourceSummary.active} active or checkable</small></article></div></section>
    <section className={styles.manualIntake}>
      <div className={styles.manualHead}>
        <div><span className={styles.kicker}>MANUAL OPPORTUNITY INTAKE</span><h2>Add from an official source.</h2><p className={styles.editorHint}>Capture an opportunity that has no feed. Oportia stores it as a private draft; a separate human verification step is still required.</p></div>
        <Button variant="outline" onClick={()=>setManualOpen(value=>!value)}>{manualOpen?"Hide intake form":"Add an opportunity"}</Button>
      </div>
      {manualOpen&&<form className={styles.manualForm} onSubmit={createManualDraft}>
        <label>Opportunity title<Input required maxLength={220} value={manual.title} onChange={e=>setManual(v=>({...v,title:e.target.value}))} placeholder="Exact title from the official page"/></label>
        <label>Organisation / provider<Input required maxLength={180} value={manual.organization} onChange={e=>setManual(v=>({...v,organization:e.target.value}))} placeholder="Official organisation name"/></label>
        <label>Opportunity type<Input required value={manual.opportunity_type} onChange={e=>setManual(v=>({...v,opportunity_type:e.target.value}))} placeholder="Scholarship, job, grant, fellowship…"/></label>
        <label>Official source page<Input required type="url" value={manual.source_url} onChange={e=>setManual(v=>({...v,source_url:e.target.value}))} placeholder="https://official-organisation.org/opportunity"/></label>
        <label>Application URL (if different)<Input type="url" value={manual.application_url} onChange={e=>setManual(v=>({...v,application_url:e.target.value}))} placeholder="https://official-organisation.org/apply"/></label>
        <label>Deadline (optional)<Input type="date" value={manual.application_deadline} onChange={e=>setManual(v=>({...v,application_deadline:e.target.value}))}/></label>
        <label>Country / eligible region<Input value={manual.country} onChange={e=>setManual(v=>({...v,country:e.target.value}))} placeholder="Global, Kenya, Germany…"/></label>
        <label>Location<Input value={manual.location} onChange={e=>setManual(v=>({...v,location:e.target.value}))} placeholder="Remote, Nairobi, Berlin…"/></label>
        <label className={styles.manualWide}>Description<textarea required rows={4} value={manual.description} onChange={e=>setManual(v=>({...v,description:e.target.value}))} placeholder="Summarise the official opportunity. Do not guess missing details."/></label>
        <label className={styles.manualWide}>Eligibility<textarea rows={3} value={manual.eligibility} onChange={e=>setManual(v=>({...v,eligibility:e.target.value}))} placeholder="Who is eligible? Leave blank if the source does not state it."/></label>
        <label className={styles.manualWide}>Application requirements<textarea rows={3} value={manual.application_requirements} onChange={e=>setManual(v=>({...v,application_requirements:e.target.value}))} placeholder="Required documents, qualifications and application steps."/></label>
        <label className={styles.manualWide}>Benefits / funding<textarea rows={2} value={manual.benefits} onChange={e=>setManual(v=>({...v,benefits:e.target.value}))} placeholder="Only enter benefits confirmed by the official source."/></label>
        <div className={styles.manualActions}><Button type="submit" disabled={manualSaving||!safePublicHttpsUrl(manual.source_url.trim())}>{manualSaving?"Creating private draft…":"Save private draft"}</Button><span>Pending · Unverified · Not public</span></div>
      </form>}
    </section>
    <section className={styles.workspace}>
      <aside className={styles.queue}><div className={styles.queueHead}><div><span className={styles.kicker}>REVIEW QUEUE</span><h2>Prioritized listings</h2></div><Badge>{items.length}</Badge></div><div className={styles.search}><Filter size={15}/><Input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Filter by title or organisation"/></div>
        <div className={styles.intelFilters}>{([{id:"all",label:"All"},{id:"incomplete",label:"Incomplete"},{id:"expired",label:"Expired"},{id:"duplicates",label:"Duplicates"},{id:"no-deadline",label:"No deadline"},{id:"no-link",label:"No application link"},{id:"no-eligibility",label:"No eligibility"},{id:"no-requirements",label:"No requirements"},{id:"no-description",label:"No description"},{id:"no-benefits",label:"No benefits / funding"}] as {id:QueueFilter;label:string}[]).map(option=><button key={option.id} className={queueFilter===option.id?styles.intelFilterActive:styles.intelFilter} onClick={()=>setQueueFilter(option.id)}>{option.label}</button>)}</div>
        {isLoading?<p className={styles.muted}>Loading pending listings…</p>:isError?<p className={styles.error}>{(error as Error)?.message||"Could not load the review queue."}</p>:filtered.length===0?<p className={styles.muted}>No opportunities match this filter.</p>:<div className={styles.queueList}>{filtered.map(row=><button key={row.item.id} className={`${styles.queueItem} ${(current?.id===row.item.id)?styles.active:""}`} onClick={()=>choose(row.item)}><strong>{row.item.title}</strong><span>{row.item.organization}</span><small>{row.item.country||"Location not specified"} · {formatDisplayDate(row.item.created_at)}</small><span className={styles.intelFlags}>{row.expired&&<em><AlertTriangle size={11}/> Deadline passed</em>}{row.duplicate&&<em><Copy size={11}/> Possible duplicate</em>}{row.missing.length>0&&<em><AlertTriangle size={11}/> {row.missing.length} missing fields</em>}</span></button>)}</div>}
      </aside>
      <section className={styles.review}>{!current?<div className={styles.blank}><ShieldCheck size={32}/><h2>Choose a listing to review</h2><p>Pending opportunities remain private until an administrator completes the checks and publishes them.</p></div>:<>
        <div className={styles.reviewTop}><Badge variant="warning">Pending verification</Badge><span>{current.opportunity_type||"Opportunity"}</span></div><h2>{current.title}</h2><p className={styles.org}>{current.organization}</p>
        <div className={styles.facts}><div><span>Location</span><strong>{current.location||current.country||"Not specified"}</strong></div><div><span>Deadline</span><strong>{formatDisplayDate(current.application_deadline)||"Not listed"}</strong></div></div>
        <section className={styles.detail}><h3>Opportunity description</h3><p>{current.description||"No description supplied."}</p></section>
        <section className={styles.detail}><h3>Eligibility</h3><p>{current.eligibility||"No eligibility details supplied."}</p>{current.eligible_countries?.length? <p><b>Eligible countries:</b> {current.eligible_countries.join(", ")}</p>:null}</section>
        <section className={styles.detail}><h3>Benefits and funding</h3><p>{current.benefits||current.funding_details||"No benefits or funding details supplied."}</p></section>
          <section className={styles.detail}><h3>Application requirements</h3><p>{current.application_requirements||"No requirements supplied."}</p></section>
        <section className={styles.editor}><span className={styles.kicker}>DATA QUALITY EDITOR</span><h3>Complete missing details</h3><p className={styles.editorHint}>Correct or enrich the imported record using the official listing. Saving does not verify or publish it.</p>
          <label className={styles.fieldLabel}>Opportunity description</label><textarea value={editing.description} onChange={e=>setEditing(v=>({...v,description:e.target.value}))} rows={5} placeholder="Summarise the opportunity using the official listing. Include key duties, study area or programme details."/><Button variant="outline" onClick={analyzeOfficialPage} disabled={enriching}>{enriching?"Analyzing official page…":"Analyze official page"}<RefreshCw size={14}/></Button>
          {suggestions&&<div className={styles.enrichment}><strong>Page analysis suggestions</strong><p className={styles.editorHint}>Source checked: {suggestions.sourceUrl}</p>{suggestions.pageTitle&&<p><b>Page title:</b> {suggestions.pageTitle}</p>}{suggestions.description&&<p><b>Description:</b> {suggestions.description}</p>}{suggestions.deadline&&<p><b>Possible deadline:</b> {suggestions.deadline}</p>}{suggestions.notes.map((note,i)=><p key={i}>• {note}</p>)}<Button size="sm" onClick={applySuggestions}>Copy detected details into editor</Button></div>}
          <label className={styles.fieldLabel}>Organisation / provider</label><Input value={editing.organization} onChange={e=>setEditing(v=>({...v,organization:e.target.value}))} placeholder="Official organisation name"/>
          <label className={styles.fieldLabel}>Opportunity type</label><Input value={editing.opportunity_type} onChange={e=>setEditing(v=>({...v,opportunity_type:e.target.value}))} placeholder="Job, scholarship, grant, fellowship…"/>
          <label className={styles.fieldLabel}>Official application URL</label><Input value={editing.application_url} onChange={e=>setEditing(v=>({...v,application_url:e.target.value}))} placeholder="https://official-provider.org/apply"/>
          <label className={styles.fieldLabel}>Eligibility</label><textarea value={editing.eligibility} onChange={e=>setEditing(v=>({...v,eligibility:e.target.value}))} rows={3} placeholder="Who can apply? Include nationality, education and experience restrictions."/>
          <label className={styles.fieldLabel}>Eligible countries (comma-separated)</label><Input value={editing.eligible_countries} onChange={e=>setEditing(v=>({...v,eligible_countries:e.target.value}))} placeholder="Kenya, Uganda, Global"/>
          <label className={styles.fieldLabel}>Benefits / funding</label><textarea value={editing.benefits} onChange={e=>setEditing(v=>({...v,benefits:e.target.value}))} rows={3} placeholder="Salary, stipend, tuition, grant amount or other benefits"/>
          <label className={styles.fieldLabel}>Application requirements</label><textarea value={editing.application_requirements} onChange={e=>setEditing(v=>({...v,application_requirements:e.target.value}))} rows={3} placeholder="Documents and steps required by the provider"/>
          <Button variant="outline" onClick={saveDetails} disabled={savingDetails||!editing.organization.trim()||!safePublicHttpsUrl(editing.application_url.trim())}>{savingDetails?"Saving details…":"Save details (keep pending)"}</Button>
          <div className={styles.qualityFlags}><span className={editing.application_url.trim()&&/^https:\/\//i.test(editing.application_url.trim())?styles.qualityOk:styles.qualityMissing}>{editing.application_url.trim()?"Application URL entered":"Application URL missing"}</span><span className={editing.eligibility.trim()?styles.qualityOk:styles.qualityMissing}>{editing.eligibility.trim()?"Eligibility entered":"Eligibility missing"}</span><span className={editing.application_requirements.trim()?styles.qualityOk:styles.qualityMissing}>{editing.application_requirements.trim()?"Requirements entered":"Requirements missing"}</span></div>
        </section>
        <div className={styles.links}>{safePublicHttpsUrl(current.source_url||current.canonical_url||"")&&<a href={safePublicHttpsUrl(current.source_url||current.canonical_url||"")!.toString()} target="_blank" rel="noopener noreferrer">Original source <ExternalLink size={14}/></a>}{safePublicHttpsUrl(current.application_url||"")&&<a href={safePublicHttpsUrl(current.application_url||"")!.toString()} target="_blank" rel="noopener noreferrer">Application page <ExternalLink size={14}/></a>}</div>
        <div className={styles.verification}><span className={styles.kicker}>VERIFICATION CHECKLIST</span><h3>Confirm every item before publishing</h3>
          {([ ["source","Official source is genuine and the listing is present"],["deadline","Deadline is accurate, current, or explicitly not applicable"],["eligibility","Eligibility and country restrictions are clear"],["requirements","Benefits, requirements and application route are checked"] ] as [keyof typeof checks,string][]).map(([key,label])=><label className={styles.check} key={key}><input type="checkbox" checked={checks[key]} onChange={e=>setChecks(old=>({...old,[key]:e.target.checked}))}/><span>{label}</span></label>)}
          <label className={styles.fieldLabel}>Evidence URL (official page reviewed)</label><Input value={evidence} onChange={e=>setEvidence(e.target.value)} placeholder="https://official-organisation.org/opportunity"/>
          <label className={styles.fieldLabel}>Review notes (optional)</label><textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={3} placeholder="Record anything important about this verification…"/>
          <div className={styles.actions}><Button onClick={approve} disabled={!!busy||isDeadlinePassed(current.application_deadline)||!editing.organization.trim()||!editing.description.trim()||!editing.eligibility.trim()||!editing.application_requirements.trim()||!safePublicHttpsUrl(evidence.trim())||!safePublicHttpsUrl(editing.application_url.trim())||!Object.values(checks).every(Boolean)}>{busy===current.id?"Saving review…":"Verify & publish"}<CheckCircle2 size={16}/></Button><Button variant="outline" onClick={reject} disabled={!!busy}><XCircle size={16}/> Reject & archive</Button></div>
          <p className={styles.warning}>{isDeadlinePassed(current.application_deadline)?"This deadline has passed. Update it from the official source before this listing can be published. ":""}Publishing makes this listing visible to everyone. Only approve after checking the official evidence yourself.</p>
        </div>
      </>}</section>
    </section>
    <section className={styles.sources} id="source-directory"><div><span className={styles.kicker}>SOURCE DIRECTORY</span><h2>Configured sources</h2><p className={styles.editorHint}>Run all active feeds together, with a small concurrency limit to protect source services.</p><div id="discovery"><Button variant="outline" onClick={discoverAll} disabled={!!importing}>{importing==="all"?"Checking all active feeds…":"Discover from all active feeds"}<RefreshCw size={14}/></Button></div></div><div className={styles.stats}><article><span>Active feeds</span><strong>{feedSources.length}</strong><small>Configured for automatic discovery</small></article><article><span>No successful check</span><strong>{neverChecked}</strong><small>Feeds without a recorded check</small></article><article><span>Stale successful checks</span><strong>{staleSources}</strong><small>Last checked over 7 days ago</small></article></div><div className={styles.sourceGrid}>{sources.map(source=><article key={source.id}><strong>{source.name}</strong><span>{source.source_type||"Source"} · {source.collection_method||"Manual"}</span><small>{source.active?"Active":"Paused"}{source.feed_url?" · Feed configured":" · Manual review"} · {sourceHealth.find(row=>row.id===source.id)?.operations_status?.replaceAll("_"," ")||"health loading"}</small><small>{sourceHealth.find(row=>row.id===source.id)?.total_opportunities??0} records · {sourceHealth.find(row=>row.id===source.id)?.pending_verification??0} pending · {sourceHealth.find(row=>row.id===source.id)?.published_opportunities??0} published · {sourceHealth.find(row=>row.id===source.id)?.expired_opportunities??0} expired</small><small>{sourceCheckLabel(source.last_checked_at)}{source.feed_url&&sourceNeedsAttention(source.last_checked_at)?" · Review recommended":""}</small>{safePublicHttpsUrl(source.url)&&<a href={safePublicHttpsUrl(source.url)!.toString()} target="_blank" rel="noopener noreferrer">Open source <ExternalLink size={12}/></a>}{source.name==="ReliefWeb Jobs & Training"&&!source.feed_url&&<div className={styles.apiSetup}><p>ReliefWeb requires an approved API appname before Oportia can retrieve listings.</p><a href="https://apidoc.reliefweb.int/" target="_blank" rel="noreferrer">Request an appname <ExternalLink size={12}/></a><Input value={reliefWebAppname} onChange={e=>setReliefWebAppname(e.target.value)} placeholder="Paste approved appname"/><Button size="sm" disabled={!reliefWebAppname.trim()||savingReliefWeb} onClick={()=>configureReliefWeb(source)}>{savingReliefWeb?"Saving…":"Save API configuration"}</Button></div>}{source.feed_url&&<Button size="sm" variant="outline" disabled={!!importing||!source.active} onClick={()=>discover(source)}>{importing===source.id?"Checking source…":"Discover new opportunities"}<RefreshCw size={13}/></Button>}</article>)}</div><p className={styles.warning}>Automatic discovery imports new records as private pending drafts. It never verifies or publishes automatically.</p></section>
  </main>;
}

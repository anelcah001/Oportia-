import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, Clock3, ExternalLink, Plus, ShieldCheck } from "lucide-react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { supabase } from "../helpers/supabase";
import { toast } from "../helpers/toast";
import styles from "./provider.module.css";

type Provider = { id:string; provider_type:string; display_name:string; legal_name?:string|null; website_url:string|null; contact_email:string; verification_status:string; country:string|null; description?:string|null; verification_notes?:string|null; member_role?:"owner"|"editor"|"viewer" };
type Submission = { id:string; title:string; organization:string; opportunity_type:string; description:string; source_url:string; application_url:string|null; application_deadline:string|null; country:string|null; location:string|null; eligibility:string|null; benefits:string|null; application_requirements:string|null; status:string; reviewer_notes:string|null; created_at:string; submitted_at:string|null };
const emptyForm = { title:"", organization:"", opportunity_type:"Job", description:"", source_url:"", application_url:"", application_deadline:"", country:"", location:"", eligibility:"", benefits:"", application_requirements:"" };
const statusLabel:Record<string,string> = { draft:"Draft", submitted:"Submitted for review", under_review:"Under review", needs_changes:"Changes requested", approved:"Approved", rejected:"Not approved", withdrawn:"Withdrawn" };

export default function ProviderPage() {
  const session = supabase.getSession();
  const [providers,setProviders] = useState<Provider[]>([]);
  const [providerId,setProviderId] = useState("");
  const [submissions,setSubmissions] = useState<Submission[]>([]);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [showForm,setShowForm] = useState(false);
  const [showProfileForm,setShowProfileForm] = useState(false);
  const [editingId,setEditingId] = useState<string|null>(null);
  const [error,setError] = useState("");
  const [profile,setProfile] = useState({provider_type:"organization",display_name:"",legal_name:"",website_url:"",contact_email:session?.user?.email||"",country:"",description:""});
  const [form,setForm] = useState(emptyForm);
  const activeProvider = providers.find(p=>p.id===providerId) || providers[0];

  async function refresh() {
    setLoading(true); setError("");
    try {
      const rows = await supabase.getProviderMemberships() as any[];
      const found = rows.map(row=>row.provider_profiles?{...row.provider_profiles,member_role:row.member_role}:null).filter(Boolean) as Provider[];
      setProviders(found);
      const chosen = found.find(p=>p.id===providerId) || found[0];
      if (chosen) {
        setProviderId(chosen.id);
        const list = await supabase.getProviderSubmissions(chosen.id) as Submission[];
        setSubmissions(list);
      } else setSubmissions([]);
    } catch(e) { setError((e as Error).message || "Could not load provider workspace."); }
    finally { setLoading(false); }
  }
  useEffect(()=>{ if(session?.access_token) void refresh(); else setLoading(false); },[]);

  async function createProfile(e:React.FormEvent) {
    e.preventDefault(); setSaving(true);
    try {
      await supabase.createProviderProfile({ ...profile, legal_name:profile.legal_name.trim()||null, website_url:profile.website_url.trim()||null, country:profile.country.trim()||null, description:profile.description.trim()||null });
      toast("Provider profile created. It is awaiting identity review.");
      await refresh();
    } catch(e) { toast.error((e as Error).message); }
    finally { setSaving(false); }
  }
  async function saveProviderProfile(e:React.FormEvent) {
    e.preventDefault(); if(!activeProvider) return;
    setSaving(true);
    try {
      await supabase.updateProviderProfile(activeProvider.id,{display_name:profile.display_name.trim(),legal_name:profile.legal_name.trim()||null,website_url:profile.website_url.trim()||null,contact_email:profile.contact_email.trim(),country:profile.country.trim()||null,description:profile.description.trim()||null});
      toast("Provider profile updated.");
      setShowProfileForm(false); await refresh();
    } catch(e) { toast.error((e as Error).message); }
    finally { setSaving(false); }
  }
  function openProfileEditor() {
    if(!activeProvider) return;
    setProfile({provider_type:activeProvider.provider_type,display_name:activeProvider.display_name,legal_name:activeProvider.legal_name||"",website_url:activeProvider.website_url||"",contact_email:activeProvider.contact_email,country:activeProvider.country||"",description:activeProvider.description||""});
    setShowProfileForm(true);
  }

  async function submitOpportunity(e:React.FormEvent) {
    e.preventDefault(); if(!activeProvider) return;
    setSaving(true);
    try {
      const values={...form,application_url:form.application_url.trim()||null,application_deadline:form.application_deadline?new Date(form.application_deadline+"T23:59:59").toISOString():null,country:form.country.trim()||null,location:form.location.trim()||null,eligibility:form.eligibility.trim()||null,benefits:form.benefits.trim()||null,application_requirements:form.application_requirements.trim()||null};
      if(editingId) await supabase.updateProviderSubmission(editingId,values);
      else await supabase.createProviderSubmission(activeProvider.id,values);
      toast(editingId?"Corrected opportunity resubmitted securely. It remains private until Oportia reviews it.":"Submitted securely. Your opportunity is not public while it is being checked.");
      setForm(emptyForm); setEditingId(null); setShowForm(false); await refresh();
    } catch(e) { toast.error((e as Error).message); }
    finally { setSaving(false); }
  }
  function editSubmission(item:Submission){setEditingId(item.id);setForm({title:item.title,organization:item.organization,opportunity_type:item.opportunity_type,description:item.description,source_url:item.source_url,application_url:item.application_url||"",application_deadline:item.application_deadline?item.application_deadline.slice(0,10):"",country:item.country||"",location:item.location||"",eligibility:item.eligibility||"",benefits:item.benefits||"",application_requirements:item.application_requirements||""});setShowForm(true);window.scrollTo({top:document.body.scrollHeight,behavior:"smooth"});}
  const counts = useMemo(()=>({submitted:submissions.filter(s=>["submitted","under_review"].includes(s.status)).length,approved:submissions.filter(s=>s.status==="approved").length,changes:submissions.filter(s=>s.status==="needs_changes").length}),[submissions]);

  if(!session?.access_token) return <main className={styles.shell}>
    <header className={styles.header}><a className={styles.brand} href="/"><span className={styles.mark}>O</span> oportia<span>.</span></a><a href="/" className={styles.back}><ArrowLeft size={15}/> Discover opportunities</a></header>
    <section className={styles.providerLanding}>
      <div className={styles.providerIntro}>
        <span className={styles.kicker}>O P O R T I A&nbsp; / &nbsp;FOR PROVIDERS</span>
        <h1>Put real opportunities in reach.</h1>
        <p>Reach people actively looking for meaningful work, education and funding. Publish through a transparent review process built around trust—not pay-to-win visibility.</p>
        <div className={styles.providerActions}><Button onClick={()=>window.location.assign("/sign-up?next=%2Fprovider")}>Create provider account <ArrowRight size={16}/></Button><Button variant="outline" onClick={()=>window.location.assign("/sign-in?next=%2Fprovider")}>Sign in</Button></div>
        <div className={styles.providerPromise}><ShieldCheck size={16}/> Free to create an account. Every opportunity is reviewed before publication.</div>
      </div>
      <aside className={styles.providerPreview} aria-label="Provider workspace preview">
        <div className={styles.previewTop}><div><span className={styles.kicker}>PROVIDER STUDIO</span><h2>Your organisation, one workspace.</h2></div><span className={styles.previewDot}>● Secure</span></div>
        <div className={styles.previewStats}><div><span>Submissions</span><strong>Track</strong></div><div><span>Verification</span><strong>Clear status</strong></div><div><span>Feedback</span><strong>Direct</strong></div></div>
        <div className={styles.previewRow}><span className={styles.previewIcon}><Building2 size={18}/></span><div><b>Provider profile</b><small>Organisation details and identity review</small></div><span className={styles.previewState}>01</span></div>
        <div className={styles.previewRow}><span className={styles.previewIcon}><Plus size={18}/></span><div><b>Opportunity submission</b><small>Jobs, scholarships, grants and programmes</small></div><span className={styles.previewState}>02</span></div>
        <div className={styles.previewRow}><span className={styles.previewIcon}><ShieldCheck size={18}/></span><div><b>Review and publication</b><small>See feedback and approval progress</small></div><span className={styles.previewState}>03</span></div>
        <p className={styles.previewFoot}>A preview of the provider tools. No listings are published automatically.</p>
      </aside>
    </section>
    <section className={styles.providerSteps}><div><span>01 / REGISTER</span><h3>Tell us who you are</h3><p>Create a provider profile with your organisation's official details.</p></div><div><span>02 / VERIFY</span><h3>Establish trust</h3><p>Oportia reviews provider identity before accepting opportunity submissions.</p></div><div><span>03 / SHARE</span><h3>Reach the right people</h3><p>Submit opportunities and follow their review status from your workspace.</p></div></section>
    <section className={styles.providerBottom}><div><h2>Have an opportunity worth sharing?</h2><p>Start with a free provider account. You stay in control of your submissions.</p></div><Button onClick={()=>window.location.assign("/sign-up?next=%2Fprovider")}>Get started <ArrowRight size={15}/></Button></section>
    <footer className={styles.footer}>Oportia · Discover. Verify. Apply. <a href="/how-it-works">How verification works</a></footer>
  </main>;

  return <main className={styles.shell}>
    <header className={styles.header}><a className={styles.brand} href="/"><span className={styles.mark}>O</span> oportia<span>.</span></a><a href="/" className={styles.back}><ArrowLeft size={15}/> Discover opportunities</a></header>
    <section className={styles.hero}><span className={styles.kicker}>Oportia · Provider workspace</span><h1>Bring genuine opportunities to more people.</h1><p>Submit jobs, scholarships, grants, fellowships and programmes. Your listings remain private until Oportia completes its verification and approval process.</p><div className={styles.trust}><ShieldCheck size={17}/> Every opportunity is reviewed before publication.</div></section>
    {loading?<div className={styles.panel}>Loading your provider workspace…</div>:error?<div className={styles.notice} role="alert">{error}<Button size="sm" variant="outline" onClick={()=>void refresh()}>Try again</Button></div>:!activeProvider?<section className={styles.panel}><div className={styles.panelIcon}><Building2 size={23}/></div><span className={styles.kicker}>REGISTER AS A PROVIDER</span><h2>Create your provider profile</h2><p>Use accurate details. We may contact you to confirm your identity or authority to represent an organisation.</p><form className={styles.form} onSubmit={createProfile}>
      <label>Provider type<select value={profile.provider_type} onChange={e=>setProfile(v=>({...v,provider_type:e.target.value}))}><option value="organization">Non-profit / institution</option><option value="company">Company / employer</option><option value="individual">Individual</option><option value="recruiter">Recruitment agency</option></select></label>
      <label>Public name<Input required minLength={2} maxLength={160} value={profile.display_name} onChange={e=>setProfile(v=>({...v,display_name:e.target.value}))} placeholder="Organisation or provider name"/></label>
      <label>Legal name (if different)<Input value={profile.legal_name} onChange={e=>setProfile(v=>({...v,legal_name:e.target.value}))} placeholder="Registered legal name"/></label>
      <label>Official website (optional)<Input type="url" value={profile.website_url} onChange={e=>setProfile(v=>({...v,website_url:e.target.value}))} placeholder="https://example.org"/></label>
      <label>Contact email<Input type="email" required value={profile.contact_email} onChange={e=>setProfile(v=>({...v,contact_email:e.target.value}))} placeholder="official contact email"/></label>
      <label>Country<Input value={profile.country} onChange={e=>setProfile(v=>({...v,country:e.target.value}))} placeholder="Country"/></label>
      <label className={styles.wide}>About the provider<textarea rows={3} maxLength={3000} value={profile.description} onChange={e=>setProfile(v=>({...v,description:e.target.value}))} placeholder="What does your organisation do? If you are an individual, describe your role and the opportunities you provide."/></label>
      <div className={styles.wide}><Button type="submit" disabled={saving||!profile.display_name.trim()||!profile.contact_email.trim()}>{saving?"Creating profile…":"Submit provider profile"} <ArrowRight size={15}/></Button></div>
    </form><p className={styles.small}>Your profile starts as <b>Pending verification</b>. Creating an account does not grant permission to publish listings.</p></section>
    :<><section className={styles.workspaceHead}><div><span className={styles.kicker}>YOUR PROVIDER ACCOUNT</span><h2>{activeProvider.display_name}</h2><p>{activeProvider.provider_type.replaceAll("_"," ")} · {activeProvider.country||"Country not specified"}</p><Button size="sm" variant="outline" onClick={openProfileEditor} disabled={activeProvider.member_role!=="owner"}>Edit provider profile</Button></div><span className={activeProvider.verification_status==="verified"?styles.verified:styles.pending}><ShieldCheck size={14}/>{activeProvider.verification_status==="verified"?"Identity verified":activeProvider.verification_status==="suspended"?"Account suspended":activeProvider.verification_status==="rejected"?"Identity not verified":"Identity review pending"}</span></section>
      {showProfileForm&&<section className={styles.panel}><h2>Edit provider profile</h2><p>Keep your organisation's public details and verification contact information accurate.</p><form className={styles.form} onSubmit={saveProviderProfile}>
        <label>Public name<Input required minLength={2} maxLength={160} value={profile.display_name} onChange={e=>setProfile(v=>({...v,display_name:e.target.value}))}/></label>
        <label>Legal name<Input value={profile.legal_name} onChange={e=>setProfile(v=>({...v,legal_name:e.target.value}))}/></label>
        <label>Official website (HTTPS)<Input type="url" value={profile.website_url} onChange={e=>setProfile(v=>({...v,website_url:e.target.value}))} placeholder="https://example.org"/></label>
        <label>Contact email<Input type="email" required value={profile.contact_email} onChange={e=>setProfile(v=>({...v,contact_email:e.target.value}))}/></label>
        <label>Country<Input value={profile.country} onChange={e=>setProfile(v=>({...v,country:e.target.value}))}/></label>
        <label className={styles.wide}>About the provider<textarea rows={3} maxLength={3000} value={profile.description} onChange={e=>setProfile(v=>({...v,description:e.target.value}))}/></label>
        <div className={styles.wide}><Button type="submit" disabled={saving||!profile.display_name.trim()||!profile.contact_email.trim()}>{saving?"Saving…":"Save provider profile"}</Button> <Button type="button" variant="outline" onClick={()=>setShowProfileForm(false)}>Cancel</Button></div>
      </form></section>}
      <section className={styles.stats}><article><span>Awaiting review</span><strong>{counts.submitted}</strong></article><article><span>Approved</span><strong>{counts.approved}</strong></article><article><span>Changes requested</span><strong>{counts.changes}</strong></article></section>
      {activeProvider.verification_status==="suspended"&&<div className={styles.notice}>This provider account is suspended. New opportunity submissions are disabled. Contact Oportia support if you believe this is an error.</div>}
      <section className={styles.listingHead}><div><span className={styles.kicker}>YOUR OPPORTUNITIES</span><h2>Submissions</h2></div><Button onClick={()=>setShowForm(v=>!v)} disabled={activeProvider.verification_status!=="verified"||activeProvider.member_role==="viewer"}>{showForm?"Close form":"Submit an opportunity"} <Plus size={15}/></Button></section>
      {activeProvider.verification_status!=="verified"&&<div className={styles.notice}>You can prepare your provider profile now, but Oportia must verify your identity before you can submit opportunities. {activeProvider.verification_notes||"We will update this status after the identity review."}</div>}
      {activeProvider.member_role==="viewer"&&<div className={styles.notice}>You have view-only access to this provider account. An owner or editor can submit and update opportunities.</div>}{showForm&&activeProvider.verification_status==="verified"&&<section className={styles.panel}><h2>{editingId?"Correct your opportunity":"Opportunity details"}</h2><p>Provide accurate details and link to the official source. Do not include information that the source does not confirm.</p><form className={styles.form} onSubmit={submitOpportunity}>
        <label>Opportunity title<Input required minLength={5} maxLength={240} value={form.title} onChange={e=>setForm(v=>({...v,title:e.target.value}))} placeholder="Exact opportunity title"/></label>
        <label>Organisation offering it<Input required value={form.organization} onChange={e=>setForm(v=>({...v,organization:e.target.value}))} placeholder="Official organisation name"/></label>
        <label>Opportunity type<select value={form.opportunity_type} onChange={e=>setForm(v=>({...v,opportunity_type:e.target.value}))}>{["Job","Scholarship","Grant","Internship","Fellowship","Training","Programme","Other"].map(x=><option key={x}>{x}</option>)}</select></label>
        <label>Application deadline<Input type="date" value={form.application_deadline} onChange={e=>setForm(v=>({...v,application_deadline:e.target.value}))}/></label>
        <label>Official opportunity source URL<Input type="url" required value={form.source_url} onChange={e=>setForm(v=>({...v,source_url:e.target.value}))} placeholder="https://official-website.org/opportunity"/></label>
        <label>Direct application URL (required before approval)<Input type="url" required value={form.application_url} onChange={e=>setForm(v=>({...v,application_url:e.target.value}))} placeholder="https://official-website.org/apply"/></label>
        <label>Country / eligible region<Input value={form.country} onChange={e=>setForm(v=>({...v,country:e.target.value}))} placeholder="Global, Kenya, etc."/></label>
        <label>Location<Input value={form.location} onChange={e=>setForm(v=>({...v,location:e.target.value}))} placeholder="Remote, Nairobi, etc."/></label>
        <label className={styles.wide}>Description<textarea required minLength={30} maxLength={20000} rows={5} value={form.description} onChange={e=>setForm(v=>({...v,description:e.target.value}))} placeholder="Describe the opportunity accurately."/></label>
        <label className={styles.wide}>Eligibility<textarea required rows={3} value={form.eligibility} onChange={e=>setForm(v=>({...v,eligibility:e.target.value}))} placeholder="Who can apply? Include restrictions stated by the provider."/></label>
        <label className={styles.wide}>Benefits / funding<textarea rows={3} value={form.benefits} onChange={e=>setForm(v=>({...v,benefits:e.target.value}))} placeholder="Only state benefits confirmed by the official source."/></label>
        <label className={styles.wide}>Application requirements<textarea required rows={3} value={form.application_requirements} onChange={e=>setForm(v=>({...v,application_requirements:e.target.value}))} placeholder="Documents, qualifications and steps required."/></label>
        <div className={styles.wide}><Button type="submit" disabled={saving||!form.source_url.trim()||form.description.trim().length<30}>{saving?(editingId?"Resubmitting…":"Submitting securely…"):(editingId?"Resubmit corrected opportunity":"Submit for Oportia review")} <ArrowRight size={15}/></Button></div>
      </form><p className={styles.small}><ShieldCheck size={14}/> Submission is private and unverified. Oportia administrators must verify the provider and this specific opportunity before publication.</p></section>}
      <section className={styles.submissions}>{submissions.length===0?<div className={styles.empty}><Clock3 size={24}/><h3>No submissions yet</h3><p>When you submit an opportunity, its review progress will appear here.</p></div>:submissions.map(item=><article key={item.id} className={styles.submission}><div><span className={styles.kicker}>{item.opportunity_type}</span><h3>{item.title}</h3><p>{item.organization} · {new Date(item.created_at).toLocaleDateString()}</p>{item.status==="needs_changes"&&<Button size="sm" variant="outline" onClick={()=>editSubmission(item)}>Edit and resubmit</Button>}{item.reviewer_notes&&<p className={styles.reviewNote}><b>Oportia feedback:</b> {item.reviewer_notes}</p>}</div><div className={styles.submissionStatus}><span className={item.status==="approved"?styles.verified:styles.pending}>{statusLabel[item.status]||item.status}</span><a href={item.source_url} target="_blank" rel="noreferrer">Source <ExternalLink size={13}/></a></div></article>)}</section>
    </>}
    <footer className={styles.footer}>Oportia · Discover. Verify. Apply. <a href="/how-it-works">How verification works</a></footer>
  </main>;
}

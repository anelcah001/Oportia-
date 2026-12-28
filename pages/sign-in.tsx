import { useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { supabase } from "../helpers/supabase";
import { toast } from "../helpers/toast";
import styles from "./auth.module.css";

export default function SignInPage() {
  const requestedNext = new URLSearchParams(window.location.search).get("next");
  const nextPath = requestedNext && requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/";
  const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [show,setShow]=useState(false); const [busy,setBusy]=useState(false);
  async function googleSignIn(){try{await supabase.signInWithGoogle(nextPath);}catch(err){toast.error((err as Error).message||"Google sign-in is unavailable. Check the Google provider settings in Supabase.");}}
  async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);try{await supabase.signIn(email,password);toast("Welcome back to Oportia");window.location.assign(nextPath);}catch(err){toast.error((err as Error).message||"Unable to sign in");}finally{setBusy(false);}}
  return <main className={styles.authShell}><a href="/" className={styles.back}><ArrowLeft size={16}/> Back to discovery</a><section className={styles.authCard}><a href="/" className={styles.brand}><span className={styles.mark}>O</span><span>oportia<span className={styles.dot}>.</span></span></a><div className={styles.kicker}>YOUR NEXT CHAPTER</div><h1>Welcome back.</h1><p className={styles.intro}>Sign in to save opportunities and keep your applications moving.</p><Button type="button" variant="outline" onClick={googleSignIn} style={{width:"100%",marginBottom:16}}>Continue with Google</Button><form onSubmit={submit}><label>Email address</label><Input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/><label>Password</label><div className={styles.password}><Input type={show?"text":"password"} required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password"/><button type="button" onClick={()=>setShow(!show)} aria-label="Toggle password visibility">{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div><div className={styles.switch} style={{textAlign:"right",marginTop:0}}><a href="/forgot-password">Forgot password?</a></div><Button type="submit" disabled={busy}>{busy?"Signing in...":"Sign in"}<ArrowRight size={16}/></Button></form><div className={styles.switch}>New to Oportia? <a href="/sign-up">Create an account</a></div><div className={styles.secure}><ShieldCheck size={15}/> Your account is protected by Supabase authentication.</div></section></main>;
}

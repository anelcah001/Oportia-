import { useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { supabase } from "../helpers/supabase";
import { toast } from "../helpers/toast";
import styles from "./auth.module.css";

export default function SignUpPage() {
  const requestedNext = new URLSearchParams(window.location.search).get("next");
  const nextPath = requestedNext && requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  async function googleSignIn() { try { await supabase.signInWithGoogle(nextPath); } catch (err) { toast.error((err as Error).message || "Google sign-in is unavailable. Check the Google provider settings in Supabase."); } }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const result = await supabase.signUp(email, password, name, nextPath);
      if (result?.access_token) {
        toast("Your Oportia account is ready");
        window.location.assign(nextPath);
      } else {
        toast("Check your email to confirm your account");
        window.location.assign(nextPath === "/" ? "/sign-in" : `/sign-in?next=${encodeURIComponent(nextPath)}`);
      }
    } catch (err) {
      toast.error((err as Error).message || "Unable to create account");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.authShell}>
      <a href="/" className={styles.back}><ArrowLeft size={16} /> Back to discovery</a>
      <section className={styles.authCard}>
        <a href="/" className={styles.brand}><span className={styles.mark}>O</span><span>oportia<span className={styles.dot}>.</span></span></a>
        <div className={styles.kicker}>MAKE YOUR NEXT MOVE</div>
        <h1>Make room for more.</h1>
        <p className={styles.intro}>Create your free account to save opportunities and track the ones you pursue.</p>
        <Button type="button" variant="outline" onClick={googleSignIn} style={{width:"100%",marginBottom:16}}>Continue with Google</Button>
        <form onSubmit={submit}>
          <label>Full name</label>
          <Input required autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" />
          <label>Email address</label>
          <Input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
          <label>Password</label>
          <div className={styles.password}>
            <Input type={showPassword ? "text" : "password"} required minLength={10} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 10 characters" />
            <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          <p className={styles.intro}>Use at least 10 characters. A unique password helps protect your account.</p>
          <Button type="submit" disabled={busy}>{busy ? "Creating account..." : "Create account"}<ArrowRight size={16} /></Button>
        </form>
        <div className={styles.switch}>Already have an account? <a href="/sign-in">Sign in</a></div>
        <div className={styles.secure}><ShieldCheck size={15} /> Your details stay protected.</div>
      </section>
    </main>
  );
}

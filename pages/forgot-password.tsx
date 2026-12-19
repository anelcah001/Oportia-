import { useState } from "react";
import { ArrowLeft, ArrowRight, Mail } from "lucide-react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { supabase } from "../helpers/supabase";
import { toast } from "../helpers/toast";
import styles from "./auth.module.css";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await supabase.requestPasswordReset(email.trim());
      setSent(true);
      toast("If an account exists for that email, a reset link is on its way.");
    } catch (err) {
      toast.error((err as Error).message || "Could not send the reset email.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.authShell}>
      <a href="/sign-in" className={styles.back}><ArrowLeft size={16} /> Back to sign in</a>
      <section className={styles.authCard}>
        <a href="/" className={styles.brand}><span className={styles.mark}>O</span><span>oportia<span className={styles.dot}>.</span></span></a>
        <div className={styles.kicker}>ACCOUNT RECOVERY</div>
        <h1>Forgot your password?</h1>
        <p className={styles.intro}>Enter the email address connected to your Oportia account. We'll send a secure reset link if an account matches.</p>
        {sent ? (
          <div className={styles.secure}><Mail size={17} /> Check your inbox and spam folder for the reset email.</div>
        ) : (
          <form onSubmit={submit}>
            <label>Email address</label>
            <Input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
            <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send reset link"}<ArrowRight size={16} /></Button>
          </form>
        )}
      </section>
    </main>
  );
}

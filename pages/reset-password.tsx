import { useState } from "react";
import { ArrowRight, Eye, EyeOff, KeyRound } from "lucide-react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { supabase } from "../helpers/supabase";
import { toast } from "../helpers/toast";
import styles from "./auth.module.css";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("The passwords do not match.");
      return;
    }
    if (!supabase.getSession()?.access_token) {
      toast.error("Open the secure reset link from your email again.");
      return;
    }
    setBusy(true);
    try {
      await supabase.updatePassword(password);
      toast("Your password has been updated.");
      window.location.assign("/profile");
    } catch (err) {
      toast.error((err as Error).message || "Could not update your password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.authShell}>
      <section className={styles.authCard}>
        <a href="/" className={styles.brand}><span className={styles.mark}>O</span><span>oportia<span className={styles.dot}>.</span></span></a>
        <div className={styles.kicker}>SECURE ACCOUNT RECOVERY</div>
        <h1>Choose a new password.</h1>
        <p className={styles.intro}>Use at least 10 characters. Avoid passwords you use on other websites.</p>
        <form onSubmit={submit}>
          <label>New password</label>
          <div className={styles.password}>
            <Input type={showPassword ? "text" : "password"} required minLength={10} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 10 characters" />
            <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide passwords" : "Show passwords"}>
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          <label>Confirm new password</label>
          <Input type={showPassword ? "text" : "password"} required minLength={10} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Enter it again" />
          <Button type="submit" disabled={busy}>{busy ? "Updating…" : "Update password"}<ArrowRight size={16} /></Button>
        </form>
        <p className={styles.switch}>Remembered your password? <a href="/sign-in">Back to sign in</a></p>
        <div className={styles.secure}><KeyRound size={15} /> Your password is securely managed by Supabase.</div>
      </section>
    </main>
  );
}

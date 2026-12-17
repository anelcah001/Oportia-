import { useEffect, useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { Button } from "../components/Button";
import { supabase } from "../helpers/supabase";
import styles from "./auth.module.css";

export default function AuthCallbackPage(){
  const [message,setMessage]=useState("Confirming your secure email link…"); const [failed,setFailed]=useState(false);
  useEffect(()=>{let active=true;(async()=>{try{const result=await supabase.completeAuthCallback();if(!active)return;if(result.type==="recovery"){window.location.replace("/reset-password");return;}setMessage("Your email is confirmed. Your Oportia account is ready.");window.setTimeout(()=>window.location.replace("/"),1200);}catch(e){if(active){setFailed(true);setMessage((e as Error).message||"This link is invalid or expired.");}}})();return()=>{active=false;};},[]);
  return <main className={styles.authShell}><section className={styles.authCard}><a href="/" className={styles.brand}><span className={styles.mark}>O</span><span>oportia<span className={styles.dot}>.</span></span></a><div className={styles.kicker}>SECURE ACCOUNT LINK</div><h1>{failed?"We couldn't confirm that link.":"Almost there."}</h1><p className={styles.intro}>{message}</p><div className={styles.secure}>{failed?<ShieldAlert size={17}/>:<CheckCircle2 size={17}/>} {failed?"Request a fresh link and try again.":"You can safely continue to Oportia."}</div>{failed&&<Button onClick={()=>window.location.assign("/sign-in")}>Go to sign in</Button>}</section></main>;
}

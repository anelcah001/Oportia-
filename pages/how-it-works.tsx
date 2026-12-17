import { ArrowLeft, ArrowRight, BookOpenCheck, Compass, ExternalLink, FileSearch, ShieldCheck } from "lucide-react";
import { Button } from "../components/Button";
import { Badge } from "../components/Badge";
import styles from "./how-it-works.module.css";

const steps = [
  { number: "01", icon: Compass, title: "Discover", text: "Explore scholarships, jobs, grants, fellowships, training and other opportunities from organisations around the world. Search by the things that matter to you." },
  { number: "02", icon: ShieldCheck, title: "Verify", text: "Newly discovered listings stay private while they are reviewed. An administrator checks the original source, deadline, eligibility and application requirements before a listing can be published as verified." },
  { number: "03", icon: BookOpenCheck, title: "Apply", text: "Read the opportunity details, check the provider's own instructions, prepare your documents and follow the official application route. Save listings and track your progress in your account." },
];

export default function HowItWorksPage() {
  return <main className={styles.page}>
    <header className={styles.header}>
      <a href="/" className={styles.back}><ArrowLeft size={16}/> Back to discovery</a>
      <a href="/" className={styles.brand}><span className={styles.mark}>O</span> oportia<span className={styles.dot}>.</span></a>
      <span className={styles.headerTag}>OUR APPROACH</span>
    </header>

    <section className={styles.hero}>
      <Badge variant="success"><ShieldCheck size={13}/> Built around trust</Badge>
      <span className={styles.kicker}>DISCOVER · VERIFY · APPLY</span>
      <h1>Clarity before opportunity.</h1>
      <p>Finding a real opportunity is only the beginning. Oportia helps you understand what is available, what has been checked and where to take your next step.</p>
    </section>

    <section className={styles.steps} aria-label="How Oportia works">
      {steps.map(({number,icon:Icon,title,text})=><article className={styles.step} key={number}>
        <div className={styles.stepTop}><span>{number}</span><Icon size={22}/></div>
        <h2>{title}</h2>
        <p>{text}</p>
      </article>)}
    </section>

    <section className={styles.standard}>
      <div className={styles.standardIcon}><FileSearch size={22}/></div>
      <div><span className={styles.kicker}>THE OPORTIA STANDARD</span><h2>Not every imported listing is ready for you.</h2><p>We may collect listing details from official feeds and sources to help our review team find opportunities. Those records remain drafts. They do not appear in public discovery until a reviewer checks the evidence and deliberately publishes them.</p></div>
    </section>

    <section className={styles.checks}>
      <h2>What our review is designed to check</h2>
      <ul>
        <li><ShieldCheck size={17}/><span><strong>Source authenticity</strong> — is the opportunity present on a genuine, official source?</span></li>
        <li><ShieldCheck size={17}/><span><strong>Deadline accuracy</strong> — is the closing date current, or is the absence of a deadline clear?</span></li>
        <li><ShieldCheck size={17}/><span><strong>Eligibility clarity</strong> — are applicant and country requirements understandable?</span></li>
        <li><ShieldCheck size={17}/><span><strong>Application route</strong> — are the requirements, benefits and official application path clear?</span></li>
      </ul>
    </section>

    <section className={styles.caution}>
      <h2>A useful guide, not a promise.</h2>
      <p>Verification means a listing has passed Oportia's review process. It does not mean that an organisation endorses Oportia, that an application will succeed, or that every detail will remain unchanged. Always confirm the latest information on the provider's official website before sharing documents, paying fees or applying.</p>
      <a href="https://oportia.floot.app" target="_blank" rel="noreferrer">Visit Oportia <ExternalLink size={13}/></a>
    </section>

    <footer className={styles.footer}><span>oportia<span className={styles.dot}>.</span></span><span>Discover. Verify. Apply.</span><Button onClick={()=>window.location.assign("/")}>Explore opportunities <ArrowRight size={15}/></Button></footer>
  </main>;
}

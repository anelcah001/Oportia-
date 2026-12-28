import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUpRight, Bookmark, BriefcaseBusiness, CheckCircle2, ChevronRight, Compass, GraduationCap, HeartHandshake, Landmark, MapPin, Palette, Search, ShieldCheck, Sparkles, Users } from "lucide-react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Badge } from "../components/Badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/Select";
import { supabase } from "../helpers/supabase";
import { matchOpportunity } from "../helpers/matching";
import { formatDisplayDate } from "../helpers/formatDate";
import { isDeadlinePassed } from "../helpers/deadline";
import styles from "./_index.module.css";

type Opportunity = {
  id: string; title: string; slug: string | null; organization: string; opportunity_type: string;
  country: string | null; location: string | null; application_deadline: string | null;
  is_remote: boolean | null; is_featured: boolean | null; category_id: string | null;
  eligible_countries?: string[] | null; eligibility?: string | null;
};
type Category = { id: string; name: string; slug: string; sort_order?: number };
type Profile = { nationality?:string|null; education_level?:string|null; field_of_study?:string|null; experience_level?:string|null; opportunity_types?:string[]|null; preferred_countries?:string[]|null; interests?:string[]|null; remote_only?:boolean|null };

const categoryIcons = [GraduationCap, BriefcaseBusiness, Landmark, HeartHandshake, Palette, Users];

function formatDeadline(value: string | null) {
  if (!value) return "Deadline not listed";
  const formatted = formatDisplayDate(value);
  return formatted ? `Closes ${formatted}` : "Deadline not listed";
}

export default function HomePage() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const { data: categories = [], isLoading: categoriesLoading } = useQuery<Category[]>({ queryKey: ["categories"], queryFn: () => supabase.getCategories() });
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState("");
  const queryVersion = useRef(0);
  useEffect(() => {
    const version = ++queryVersion.current;
    let active = true;
    setOpportunities([]); setIsLoading(true); setIsError(false); setError(null);
    setIsLoadingMore(false); setLoadMoreError(""); setHasMore(false);
    supabase.getOpportunities(search, activeCategory, 0, 60)
      .then((rows: Opportunity[]) => { if (!active || queryVersion.current !== version) return; setOpportunities(rows); setHasMore(rows.length === 60); })
      .catch((reason: unknown) => { if (!active || queryVersion.current !== version) return; setIsError(true); setError(reason instanceof Error ? reason : new Error("Unable to load opportunities.")); })
      .finally(() => { if (active && queryVersion.current === version) setIsLoading(false); });
    return () => { active = false; };
  }, [search, activeCategory]);
  const loadMore = async () => {
    if (isLoadingMore || !hasMore) return;
    const version = queryVersion.current;
    setIsLoadingMore(true); setLoadMoreError("");
    try {
      const rows = await supabase.getOpportunities(search, activeCategory, opportunities.length, 60) as Opportunity[];
      if (queryVersion.current !== version) return;
      setOpportunities(current => [...current, ...rows]); setHasMore(rows.length === 60);
    } catch (reason) { if (queryVersion.current === version) setLoadMoreError(reason instanceof Error ? reason.message : "Unable to load more opportunities."); }
    finally { if (queryVersion.current === version) setIsLoadingMore(false); }
  };
  const session = supabase.getSession();
  const { data: profiles = [] } = useQuery<Profile[]>({ queryKey: ["matching-profile"], queryFn: () => supabase.getProfile(), enabled: !!session?.access_token });
  const profile = profiles[0];
  const hasPreferences = !!(profile?.nationality || profile?.education_level || profile?.field_of_study || profile?.experience_level || profile?.opportunity_types?.length || profile?.preferred_countries?.length || profile?.interests?.length || profile?.remote_only);
  const matched = useMemo(() => hasPreferences ? opportunities.map(item => ({ item, match: matchOpportunity(profile!, item) })).filter(result => !result.match.excluded).sort((a,b)=>b.match.score-a.match.score).slice(0,3) : [], [opportunities, profile, hasPreferences]);
  const opportunityTypes = useMemo(() => Array.from(new Set(opportunities.map(item => item.opportunity_type).filter(Boolean))).sort((a,b)=>a.localeCompare(b)), [opportunities]);
  const visibleOpportunities = useMemo(() => opportunities.filter(item => {
    if (typeFilter !== "all" && item.opportunity_type !== typeFilter) return false;
    if (countryFilter.trim() && !`${item.country || ""} ${item.location || ""}`.toLocaleLowerCase().includes(countryFilter.trim().toLocaleLowerCase())) return false;
    if (availabilityFilter === "remote" && !item.is_remote) return false;
    if (availabilityFilter === "onsite" && item.is_remote) return false;
    const deadlineTime = item.application_deadline ? new Date(item.application_deadline).getTime() : NaN;
    const hasKnownDeadline = Number.isFinite(deadlineTime);
    if (availabilityFilter === "closing" && (!hasKnownDeadline || isDeadlinePassed(item.application_deadline) || deadlineTime > Date.now() + 30*24*60*60*1000)) return false;
    if (availabilityFilter === "open" && (!hasKnownDeadline || isDeadlinePassed(item.application_deadline))) return false;
    return true;
  }), [opportunities,typeFilter,countryFilter,availabilityFilter]);

  return (
    <main className={styles.appShell}>
      <header className={styles.header}>
        <a className={styles.brand} href="/" aria-label="Oportia home">
          <span className={styles.brandMark}>O</span>
          <span className={styles.brandName}>oportia<span>.</span></span>
        </a>
        <nav className={styles.desktopNav} aria-label="Main navigation">
          <a className={styles.navActive} href="/">Discover</a>
          <a href="/saved">Saved</a>
          <a href="/applications">My applications</a>
          <a href="/news">Newsroom</a>
          <a href="/provider">For providers</a>
        </nav>
        <div className={styles.headerActions}>
          <a className={styles.signInLink} href="/provider">For providers</a>
          <a className={styles.signInLink} href={session?.access_token?"/profile":"/sign-in"}>{session?.access_token?"My account":"Sign in"}</a>
          <Button size="sm" onClick={() => window.location.assign("/sign-up")}>Join Oportia <ArrowUpRight size={15} /></Button>
        </div>
      </header>

      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <div className={styles.eyebrow}><span className={styles.eyebrowDot} /> YOUR NEXT CHAPTER STARTS HERE</div>
          <h1>Find the opportunity<br /><em>that moves you forward.</em></h1>
          <p className={styles.heroText}>Scholarships, meaningful work, grants and programmes — gathered in one trusted place, so you can focus on what comes next.</p>
          <div className={styles.heroProof}><span><ShieldCheck size={16} /> Reviewed before publication</span><i /> <span><Compass size={16} /> Built for everywhere</span></div>
        </div>
        <div className={styles.heroAside}>
          <div className={styles.orbit}><div className={styles.orbitInner}><Compass size={35} strokeWidth={1.3} /></div><span className={styles.orbitDotOne} /><span className={styles.orbitDotTwo} /></div>
          <p>Good opportunities<br />should be easier to find.</p>
          <span className={styles.asideNote}>DISCOVER · VERIFY · APPLY</span>
        </div>
      </section>

      <section className={styles.searchPanel} aria-label="Search opportunities">
        <div className={styles.searchInputWrap}><Search size={19} /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search scholarships, jobs, grants..." aria-label="Search opportunities" /></div>
        <Button className={styles.searchButton} onClick={() => window.scrollTo({ top: 650, behavior: "smooth" })}>Explore opportunities <ArrowRight size={16} /></Button>
      </section>

      <section className={styles.categorySection}>
        <div className={styles.sectionHeading}><div><span className={styles.kicker}>EXPLORE BY INTEREST</span><h2>What are you looking for?</h2></div><span className={styles.categoryCount}>{categories.filter(category => (category.sort_order ?? 999) <= 14).length || 14} areas to explore</span></div>
        <div className={styles.categoryGrid}>
          {(categoriesLoading ? [] : categories.filter(category => (category.sort_order ?? 999) <= 14)).map((category, index) => {
            const Icon = categoryIcons[index % categoryIcons.length];
            return <button key={category.id} className={`${styles.categoryTile} ${activeCategory === category.id ? styles.categorySelected : ""}`} onClick={() => { setActiveCategory(activeCategory === category.id ? "" : category.id); document.getElementById("opportunities")?.scrollIntoView({ behavior: "smooth" }); }}><span className={styles.categoryIcon}><Icon size={20} strokeWidth={1.7} /></span><span>{category.name}</span><ChevronRight size={15} className={styles.categoryArrow} /></button>;
          })}
        </div>
      </section>

      {session?.access_token && <section className={styles.matchSection}>
        <div className={styles.sectionHeading}><div><span className={styles.kicker}>PERSONALISED DISCOVERY</span><h2>Opportunities that fit.</h2></div><a className={styles.profileLink} href="/profile">Edit preferences <ArrowUpRight size={14}/></a></div>
        {!hasPreferences ? <div className={styles.matchPrompt}><div><h3>Tell us what you're looking for.</h3><p>Add your education, interests and preferred opportunity types. Oportia will use them to highlight relevant listings and flag country restrictions.</p></div><Button size="sm" onClick={()=>window.location.assign("/profile")}>Set up my profile <ArrowRight size={15}/></Button></div> : matched.length ? <div className={styles.matchGrid}>{matched.map(({item,match})=><article key={item.id} className={styles.matchCard}><div className={styles.matchTop}><Badge variant={match.label==="Strong match"?"success":"secondary"}>{match.label}</Badge><span>{match.score} match points</span></div><Link to={`/opportunity/${item.slug || item.id}`} className={styles.matchTitle}>{item.title}</Link><p>{item.organization}</p><small>{match.reasons.slice(0,2).join(" · ")}</small></article>)}</div> : <div className={styles.matchPrompt}><div><h3>No close matches in the current verified listings.</h3><p>Keep your preferences updated and explore all verified opportunities below. A match score is guidance, not an eligibility decision.</p></div><Button size="sm" variant="outline" onClick={()=>window.location.assign("/profile")}>Review preferences</Button></div>}
        <p className={styles.matchDisclaimer}>Matches are based only on information you choose to add and the details published for each opportunity. Always confirm eligibility with the official provider.</p>
      </section>}

      <section className={styles.opportunitySection} id="opportunities">
        <div className={styles.sectionHeading}><div><span className={styles.kicker}>THE OPPORTUNITY BOARD</span><h2>{activeCategory ? categories.find((c) => c.id === activeCategory)?.name : "Open opportunities"}</h2></div><span className={styles.liveLabel}><span /> VERIFIED OPPORTUNITIES</span></div>
        <div className={styles.filterBar} aria-label="Filter opportunities">
          <div className={styles.filterControl}>
            <label htmlFor="opportunity-country">Country or location</label>
            <Input id="opportunity-country" value={countryFilter} onChange={(event) => setCountryFilter(event.target.value)} placeholder="Any location" />
          </div>
          <div className={styles.filterControl}>
            <label>Opportunity type</label>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger><SelectValue placeholder="All types" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {opportunityTypes.map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className={styles.filterControl}>
            <label>Availability</label>
            <Select value={availabilityFilter} onValueChange={setAvailabilityFilter}>
              <SelectTrigger><SelectValue placeholder="Any availability" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any availability</SelectItem>
                <SelectItem value="open">Still open</SelectItem>
                <SelectItem value="closing">Closing within 30 days</SelectItem>
                <SelectItem value="remote">Remote</SelectItem>
                <SelectItem value="onsite">On-site / location-based</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {(countryFilter || typeFilter !== "all" || availabilityFilter !== "all" || activeCategory) && <Button size="sm" variant="ghost" onClick={() => { setCountryFilter(""); setTypeFilter("all"); setAvailabilityFilter("all"); setActiveCategory(""); }}>Clear filters</Button>}
        </div>
        <div className={styles.resultCount}>{visibleOpportunities.length} {visibleOpportunities.length === 1 ? "opportunity" : "opportunities"} shown</div>
        {hasMore && <p className={styles.resultCount} role="note">Filters apply to the opportunities loaded so far. Load more to search later pages too.</p>}
        {visibleOpportunities.some((item) => item.is_featured) && <div className={styles.featuredStrip}>{visibleOpportunities.filter((item) => item.is_featured).map((item) => <Link to={`/opportunity/${item.slug || item.id}`} key={item.id} className={styles.featuredCard}><Badge variant="success">Verified pick</Badge><h3>{item.title}</h3><p>{item.organization}</p><span>Explore opportunity <ArrowUpRight size={15} /></span></Link>)}</div>}
        {isLoading ? <div className={styles.loadingState}><span className={styles.loader} /> Finding verified opportunities...</div> : isError ? <div className={styles.emptyState}><ShieldCheck size={28} /><h3>We couldn't load the opportunity board.</h3><p>{(error as Error)?.message || "Please check your connection and try again."}</p><Button variant="outline" onClick={() => window.location.reload()}>Try again</Button></div> : visibleOpportunities.length > 0 ? <div className={styles.opportunityList}>{visibleOpportunities.map((item) => <article key={item.id} className={styles.opportunityCard}><div className={styles.cardTopline}><Badge variant="success"><CheckCircle2 size={12} /> Verified</Badge>{item.is_featured && <span className={styles.featuredLabel}><Sparkles size={12} /> Featured</span>}</div><Link to={`/opportunity/${item.slug || item.id}`} className={styles.opportunityTitle}>{item.title}</Link><p className={styles.organization}>{item.organization}</p><div className={styles.cardMeta}><span><MapPin size={14} /> {item.is_remote ? "Remote" : item.location || item.country || "Location not specified"}</span><span>{formatDeadline(item.application_deadline)}</span></div><div className={styles.cardFooter}><span>{item.opportunity_type || "Opportunity"}</span><Link to={`/opportunity/${item.slug || item.id}`}>View details <ArrowUpRight size={14} /></Link></div></article>)}</div> : <div className={styles.emptyState}><div className={styles.emptyIcon}><ShieldCheck size={28} /></div><span className={styles.kicker}>QUALITY BEFORE QUANTITY</span><h3>{search || activeCategory || countryFilter || typeFilter !== "all" || availabilityFilter !== "all" ? "No verified matches for these filters." : "We're preparing the first verified listings."}</h3><p>Only confirmed listings appear here — never unverified feed imports. Try adjusting your search or clearing filters.</p><Button variant="outline" onClick={() => { setSearch(""); setActiveCategory(""); setCountryFilter(""); setTypeFilter("all"); setAvailabilityFilter("all"); }}>Clear filters <ArrowRight size={15} /></Button></div>}
        {!isLoading && hasMore && <div className={styles.loadingState}><Button variant="outline" onClick={loadMore} disabled={isLoadingMore}>{isLoadingMore ? "Loading more..." : "Load more opportunities"} <ArrowRight size={15} /></Button>{loadMoreError && <p role="alert">{loadMoreError}</p>}</div>}
      </section>

      <section className={styles.trustBand}><div className={styles.trustIcon}><ShieldCheck size={24} /></div><div><h3>Trust is part of the opportunity.</h3><p>We check sources and key details before a listing earns its verified status.</p></div><a href="/how-it-works">How Oportia works <ArrowUpRight size={15} /></a></section>

      <footer className={styles.footer}><a className={styles.brand} href="/"><span className={styles.brandMark}>O</span><span className={styles.brandName}>oportia<span>.</span></span></a><span>Discover. Verify. Apply.</span><span>© 2026 Oportia</span><span><a href="/news">Newsroom</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/how-it-works">How it works</a></span></footer>

      <nav className={styles.mobileNav} aria-label="Mobile navigation"><a className={styles.mobileActive} href="/"><Compass size={19} /><span>Discover</span></a><a href="/saved"><Bookmark size={19} /><span>Saved</span></a><a href="/applications"><CheckCircle2 size={19} /><span>Track</span></a><a href="/profile"><Users size={19} /><span>Profile</span></a></nav>
    </main>
  );
}

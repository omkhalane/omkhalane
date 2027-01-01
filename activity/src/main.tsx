import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { CalendarHeatmap, type CalendarDay } from "@thilakbhat/heatmap-ui";
import "@thilakbhat/heatmap-ui/styles.css";

type Contribution = { date: string; count: number };
const USER = "omkhalane";
const COLORS = ["#0e4429", "#006d32", "#26a641", "#39d353"];
const EMPTY = "#242321";
const DAY = 86400000;
const today = () => new Date().toISOString().slice(0, 10);

function App() {
  const [days, setDays] = useState<Contribution[]>([]);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("last");
  useEffect(() => {
    const controller = new AbortController();
    fetch(`https://github-contributions-api.jogruber.de/v4/${USER}?y=all`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Contribution service unavailable.");
        const body = await response.json();
        if (!Array.isArray(body.contributions)) throw new Error("No contribution data returned.");
        const cutoff = today();
        const clean = body.contributions.filter((d: any) =>
          typeof d.date === "string" && /^\\d{4}-\\d{2}-\\d{2}$/.test(d.date) &&
          d.date <= cutoff && Number.isSafeInteger(d.count) && d.count >= 0
        ).map((d: any) => ({ date: d.date, count: d.count }));
        if (!clean.length) throw new Error("No public contribution data found.");
        setDays(clean);
      })
      .catch(e => { if (e.name !== "AbortError") setError(e.message || "Unable to load activity."); });
    return () => controller.abort();
  }, []);

  const end = today();
  const years = useMemo(() => [...new Set(days.map(d => Number(d.date.slice(0,4))))].sort((a,b) => b-a), [days]);
  const to = period === "last" ? end : `${period}-12-31` < end ? `${period}-12-31` : end;
  const from = period === "last"
    ? new Date(Date.parse(to + "T00:00:00Z") - 364 * DAY).toISOString().slice(0,10)
    : `${period}-01-01`;
  const values = useMemo<CalendarDay[]>(() => days.filter(d => d.date >= from && d.date <= to).map(d => ({date:d.date,value:d.count})), [days,from,to]);
  const stats = useMemo(() => {
    const selected = days.filter(d => d.date >= from && d.date <= to);
    const total = selected.reduce((n,d) => n+d.count,0);
    const active = selected.filter(d => d.count>0).length;
    let streak=0,longest=0,peak=0;
    selected.forEach((d,i) => { if(d.value>0){streak = i===0 || selected[i-1].value===0 ? 1 : streak+1; longest=Math.max(longest,streak);} else streak=0; peak=Math.max(peak,d.count); });
    return {total,active,longest,peak};
  },[days,from,to]);

  return <main style={{maxWidth:980,margin:"0 auto",padding:"28px 22px 34px",color:"#f0f6fc",fontFamily:"Inter,ui-sans-serif,system-ui"}}>
    <header style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,flexWrap:"wrap"}}>
      <div style={{display:"flex",alignItems:"center",gap:12}}>
        <img src="https://github.com/omkhalane.png?size=64" width="38" height="38" style={{borderRadius:"50%"}}/>
        <div><a href="https://github.com/omkhalane" style={{color:"inherit",fontWeight:650,textDecoration:"none"}}>@omkhalane</a><div style={{fontSize:12,color:"#8b949e",marginTop:3}}>GitHub contributions</div></div>
      </div>
      <select value={period} onChange={e=>setPeriod(e.target.value)} style={{background:"#161b22",color:"#e6edf3",border:"1px solid #30363d",borderRadius:8,padding:"8px 11px"}}>
        <option value="last">Last 12 months</option>{years.map(y=><option key={y} value={y}>{y}</option>)}
      </select>
    </header>
    {error ? <p role="alert" style={{color:"#ff7b72",padding:"30px 0"}}>{error}</p> : !days.length ? <p style={{color:"#8b949e",padding:"30px 0"}}>Loading contributions…</p> : <>
      <div style={{overflowX:"auto",padding:"34px 0 18px"}}>
        <CalendarHeatmap values={values} from={from} to={to} colors={COLORS} emptyColor={EMPTY} weekStart={0} showMonthLabels showWeekdayLabels showLegend unitLabel={{one:"contribution",other:"contributions"}} ariaLabel={`GitHub contributions for ${USER}`} tooltip={(d:CalendarDay)=>`${d.value} contribution${d.value===1?"":"s"} on ${d.date}`} shape="rounded" cellSize={13} gap={4} style={{width:"100%"}} />
      </div>
      <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(135px,1fr))",gap:10,marginTop:12}}>
        {[["Contributions",stats.total],["Active days",stats.active],["Longest streak",stats.longest],["Best day",stats.peak]].map(([label,value])=><div key={String(label)} style={{background:"#161b22",border:"1px solid #30363d",borderRadius:10,padding:"14px 15px"}}><div style={{fontSize:12,color:"#8b949e"}}>{label}</div><div style={{fontSize:25,fontWeight:650,color:"#39d353",marginTop:8}}>{Number(value).toLocaleString()}</div></div>)}
      </section>
    </>}
    <footer style={{marginTop:20,fontSize:11,color:"#6e7681"}}>Contribution data: GitHub public activity · <a href="https://github.com/omkhalane" style={{color:"#8b949e"}}>View GitHub profile</a></footer>
  </main>;
}
createRoot(document.getElementById("root")!).render(<App/>);

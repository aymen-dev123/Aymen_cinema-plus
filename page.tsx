"use client";

import { useEffect, useMemo, useState } from "react";

type Item = { id:number; title:string; overview:string; poster:string|null; backdrop:string|null; date:string; mediaType:"movie"|"tv"; rating:number };
const tabs = [{id:"all",label:"الرائج"},{id:"movie",label:"أفلام"},{id:"tv",label:"مسلسلات"},{id:"anime",label:"أنمي"}];

export default function Home() {
  const [tab, setTab] = useState("all");
  const [items, setItems] = useState<Item[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Item|null>(null);

  async function load(kind = tab, q = query) {
    setLoading(true); setError("");
    try {
      const params = kind === "search" ? `type=search&q=${encodeURIComponent(q)}` : `type=${kind}`;
      const res = await fetch(`/api/catalog?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "وقع مشكل فتحميل المكتبة");
      setItems(data.items || []);
    } catch (e) { setError(e instanceof Error ? e.message : "خطأ غير معروف"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(tab, ""); }, [tab]);
  const heading = useMemo(() => tabs.find(t => t.id === tab)?.label || "نتائج البحث", [tab]);

  return <main>
    <header className="topbar"><div className="brand"><span className="brandMark">A+</span><div><b>aymen CINEMA PLUS</b><small>عالمك الخاص للفرجة</small></div></div><span className="private">مكتبة خاصة</span></header>
    <section className="hero"><div className="heroText"><p className="eyebrow">WELCOME TO YOUR PRIVATE LIBRARY</p><h1>كل القصص<br/><em>في مكان واحد.</em></h1><p>الأفلام، المسلسلات والأنمي — اكتشف الجديد ورجع للكلاسيكيات.</p><div className="search"><input value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==="Enter" && query.trim() && load("search",query)} placeholder="قلب على فيلم، مسلسل أو أنمي..."/><button onClick={()=>query.trim() && load("search",query)}>بحث</button></div></div><div className="heroGlow"/></section>
    <nav className="tabs">{tabs.map(t=><button key={t.id} className={tab===t.id?"active":""} onClick={()=>setTab(t.id)}>{t.label}</button>)}</nav>
    <section className="catalog"><div className="sectionHead"><div><span className="eyebrow">DISCOVER</span><h2>{heading}</h2></div><span className="muted">كتالوج متجدد</span></div>
      {loading && <p className="status">كنحمّلو ليك المكتبة...</p>}
      {error && <p className="error">{error}<br/>تأكد من إعداد TMDB_ACCESS_TOKEN في ملف .env.local.</p>}
      {!loading && !error && <div className="grid">{items.map(item=><button className="posterCard" key={`${item.mediaType}-${item.id}`} onClick={()=>setSelected(item)}>
        <div className="poster">{item.poster?<img src={item.poster} alt={item.title}/>:<div className="noPoster">A+</div>}<span className="rating">★ {item.rating.toFixed(1)}</span></div>
        <b>{item.title}</b><small>{item.date?.slice(0,4) || "—"} · {item.mediaType==="movie"?"فيلم":"مسلسل"}</small>
      </button>)}</div>}
      {!loading && !error && items.length===0 && <p className="status">ما لقيناش نتائج. جرّب اسم آخر.</p>}
    </section>
    <footer>© {new Date().getFullYear()} aymen CINEMA PLUS · بيانات الأفلام والصور عبر TMDB</footer>
    {selected && <div className="modalBackdrop" onClick={()=>setSelected(null)}><article className="modal" onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setSelected(null)}>×</button>{selected.backdrop && <img className="backdrop" src={selected.backdrop} alt=""/>}<div className="modalBody"><span className="eyebrow">{selected.date?.slice(0,4)} · {selected.mediaType==="movie"?"فيلم":"مسلسل"} · ★ {selected.rating.toFixed(1)}</span><h2>{selected.title}</h2><p>{selected.overview || "لا تتوفر نبذة حالياً."}</p><a className="watchLink" href={`/watch?title=${encodeURIComponent(selected.title)}&type=${selected.mediaType}`}>مشاهدة والبحث عن الترجمة العربية ←</a><small>المشاهدة كتحتاج رابط أو ملف فيديو قانوني يضيفه مدير المكتبة.</small></div></article></div>}
  </main>;
}

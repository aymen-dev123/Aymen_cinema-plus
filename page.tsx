"use client";

import { useEffect, useState } from "react";

export default function WatchPage() {
  const [videoUrl, setVideoUrl] = useState("");
  const [subtitleUrl, setSubtitleUrl] = useState("");
  const [subtitleName, setSubtitleName] = useState("");
  const [message, setMessage] = useState("دخل رابط فيديو قانوني أو اختار ملف فيديو من جهازك.");
  const [titleQuery, setTitleQuery] = useState("");
  const [subtitleType, setSubtitleType] = useState("movie");
  const [subtitleResults, setSubtitleResults] = useState<any[]>([]);
  const [subtitleLoading, setSubtitleLoading] = useState(false);
  const [localVideo, setLocalVideo] = useState("");
  const [localSubtitle, setLocalSubtitle] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const title = params.get("title");
    const kind = params.get("type");
    if (title) setTitleQuery(title);
    if (kind === "tv") setSubtitleType("tv");
  }, []);

  useEffect(() => () => {
    if (localVideo) URL.revokeObjectURL(localVideo);
    if (localSubtitle) URL.revokeObjectURL(localSubtitle);
  }, [localVideo, localSubtitle]);

  function chooseVideo(file?: File) {
    if (!file) return;
    if (localVideo) URL.revokeObjectURL(localVideo);
    const url = URL.createObjectURL(file);
    setLocalVideo(url);
    setVideoUrl(url);
    setMessage("الفيديو واجد. اختار ملف الترجمة العربية بصيغة VTT إذا كان متوفراً.");
  }

  async function searchArabicSubtitle() {
    if (!titleQuery.trim()) { setMessage("كتب اسم الفيلم أو المسلسل الأول."); return; }
    setSubtitleLoading(true);
    setSubtitleResults([]);
    setMessage("كنقلبو على الترجمة العربية...");
    try {
      const response = await fetch(`/api/subtitles?q=${encodeURIComponent(titleQuery.trim())}&type=${subtitleType}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "وقع مشكل فالبحث.");
      setSubtitleResults(data.results || []);
      setMessage(data.results?.length ? `لقينا ${data.results.length} ترجمة محتملة. اختار اللي كتوافق نسخة الفيديو.` : "ما لقيناش ترجمة عربية متاحة لهاد العنوان حالياً.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "تعذر البحث.");
    } finally { setSubtitleLoading(false); }
  }

  async function attachFoundSubtitle(fileId: number, fileName: string) {
    setMessage("كنحمّلو الترجمة العربية ونوجدوها للمشغل...");
    try {
      const response = await fetch(`/api/subtitles?file_id=${fileId}`);
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "تعذر تحميل الترجمة.");
      }
      const text = await response.text();
      const blob = new Blob([text], { type: "text/vtt;charset=utf-8" });
      if (localSubtitle) URL.revokeObjectURL(localSubtitle);
      const url = URL.createObjectURL(blob);
      setLocalSubtitle(url);
      setSubtitleUrl(url);
      setSubtitleName(fileName);
      setMessage("الترجمة العربية تزادت للمشغل. شعل CC واختار العربية.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "تعذر تحميل الترجمة.");
    }
  }

  function chooseSubtitle(file?: File) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".vtt")) {
      setMessage("خاص ملف الترجمة يكون بصيغة .vtt. تقدر تحوّل SRT إلى VTT.");
      return;
    }
    if (localSubtitle) URL.revokeObjectURL(localSubtitle);
    const url = URL.createObjectURL(file);
    setLocalSubtitle(url);
    setSubtitleUrl(url);
    setSubtitleName(file.name);
    setMessage("الترجمة العربية تزادت. شعل CC من مشغل الفيديو واختار Arabic.");
  }

  return <main className="watchPage">
    <header className="watchHeader"><a href="/">← الرجوع للمكتبة</a><b>aymen CINEMA PLUS</b></header>
    <section className="watchIntro">
      <span className="eyebrow">YOUR PRIVATE PLAYER</span>
      <h1>المشاهدة بالترجمة العربية</h1>
      <p>خلي الصوت باللغة الأصلية، وزيد الترجمة العربية تحت فالصورة.</p>
    </section>
    <section className="playerPanel">
      <div className="playerBox">
        {videoUrl ? <video key={videoUrl} controls playsInline crossOrigin="anonymous">
          <source src={videoUrl}/>
          {subtitleUrl && <track kind="subtitles" src={subtitleUrl} srcLang="ar" label="العربية" default/>}
        </video> : <div className="playerEmpty"><span>▶</span><b>مشغل الفيديو</b><small>اختار فيديو من جهازك أو حط رابط مباشر للفيديو</small></div>}
      </div>
      <div className="playerControls">
        <label className="fileButton">اختيار فيديو من الجهاز<input type="file" accept="video/*" onChange={e=>chooseVideo(e.target.files?.[0])}/></label>
        <label className="fileButton secondary">إضافة الترجمة العربية (.vtt)<input type="file" accept=".vtt,text/vtt" onChange={e=>chooseSubtitle(e.target.files?.[0])}/></label>
      </div>
      <div className="autoSubtitle">
        <h2>البحث التلقائي عن الترجمة العربية</h2>
        <p>كتب الاسم الأصلي ديال الفيلم أو المسلسل، والموقع يقلب ليك على الترجمات العربية المتوفرة.</p>
        <div className="subtitleSearch">
          <select value={subtitleType} onChange={e=>setSubtitleType(e.target.value)}><option value="movie">فيلم / فيلم أنمي</option><option value="tv">مسلسل / أنمي حلقات</option></select>
          <input value={titleQuery} onChange={e=>setTitleQuery(e.target.value)} onKeyDown={e=>e.key==="Enter" && searchArabicSubtitle()} placeholder="مثلاً: The Matrix أو Naruto"/>
          <button onClick={searchArabicSubtitle} disabled={subtitleLoading}>{subtitleLoading ? "كنقلب..." : "قلب على الترجمة"}</button>
        </div>
        {subtitleResults.length > 0 && <div className="subtitleResults">{subtitleResults.map((r:any)=><div className="subtitleResult" key={r.fileId}>
          <div><b>{r.title || r.release || r.fileName}</b><small>{r.year || "السنة غير معروفة"} · {r.release || r.fileName} · {r.downloads} تحميل</small></div>
          <button onClick={()=>attachFoundSubtitle(r.fileId,r.fileName)}>استعمل هاد الترجمة</button>
        </div>)}</div>}
      </div>
      <label className="urlLabel">أو رابط مباشر للفيديو
        <input value={localVideo ? "" : videoUrl} onChange={e=>{setLocalVideo("");setVideoUrl(e.target.value);}} placeholder="https://example.com/video.mp4"/>
      </label>
      <p className="playerMessage">{message}</p>
      {subtitleName && <p className="subtitleInfo">ملف الترجمة: {subtitleName}</p>}
    </section>
    <section className="subtitleHelp">
      <h2>كيفاش تخدم الترجمة؟</h2>
      <ol>
        <li>اختار الفيديو اللي عندك الحق تشوفو.</li>
        <li>جيب ملف الترجمة العربية ديالو بصيغة VTT.</li>
        <li>ضغط على إضافة الترجمة العربية.</li>
        <li>من زر CC فالفيديو اختار «العربية» باش تبان الترجمة تحت.</li>
      </ol>
      <p>الصوت كيبقى باللغة الأصلية؛ الترجمة غير كتابة على الشاشة. هاد المشغل كيدعم ملفات VTT محلية. خاص يكون عندك ملف ترجمة متزامن مع نفس نسخة الفيديو.</p>
      <p>ملاحظة: اختيار ملف من الجهاز للتجربة ما كيرفعوش للسيرفر وما كيخليهش متاح للأعضاء الآخرين. المشاركة داخل الموقع كتحتاج تخزين الفيديو والترجمة بشكل قانوني وربطهما بحسابات الموقع.</p>
    </section>
  </main>;
}

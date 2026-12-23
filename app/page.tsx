'use client';

import { useEffect, useRef, useState } from 'react';

type Clip = { id: number; start: number; end: number; title: string; source: 'manual' | 'ai' };
const time = (n: number) => { const s = Math.max(0, Math.floor(n || 0)); return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`; };

export default function Home() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [duration, setDuration] = useState(0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(15);
  const [clips, setClips] = useState<Clip[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [geminiStatus, setGeminiStatus] = useState<
  'checking' | 'active' | 'invalid' | 'missing' | 'quota' | 'error'
>('checking');

const [geminiMessage, setGeminiMessage] = useState('');

async function checkGemini() {
  setGeminiStatus('checking');
  setGeminiMessage('Memeriksa koneksi Gemini...');

  try {
    const res = await fetch('/api/gemini-status', {
      cache: 'no-store'
    });

    const data = await res.json();

    setGeminiStatus(data.status);
    setGeminiMessage(data.message);
  } catch {
    setGeminiStatus('error');
    setGeminiMessage('Tidak dapat menghubungi server Clippo.');
  }
}

useEffect(() => {
  checkGemini();
}, []);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  function choose(f?: File) {
    if (!f) return;
    if (!f.type.startsWith('video/')) { setNotice('Pilih file video yang valid.'); return; }
    if (url) URL.revokeObjectURL(url);
    setFile(f); setUrl(URL.createObjectURL(f)); setClips([]); setStart(0); setEnd(15); setNotice('');
  }
  function addClip(from=start, to=end, title='Klip manual', source:'manual'|'ai'='manual') {
    if (to <= from) { setNotice('Waktu akhir harus lebih besar dari waktu awal.'); return; }
    setClips(old => [...old, { id: Date.now()+Math.random(), start:from, end:to, title, source }]);
    setNotice('Klip ditambahkan.');
  }
  async function findAI() {
    if (!file) { setNotice('Unggah video terlebih dahulu.'); return; }
    setBusy(true); setNotice('');
    try {
      const body = new FormData(); body.append('video', file);
      const res = await fetch('/api/highlights', { method:'POST', body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analisis AI gagal.');
      if (!data.highlights?.length) throw new Error('AI belum menemukan momen yang cocok.');
      setClips(old => [...old, ...data.highlights.map((h: {start:number;end:number;title:string}, i:number) => ({id:Date.now()+i,start:h.start,end:h.end,title:h.title || 'Sorotan AI',source:'ai' as const}))]);
      setNotice(`AI menemukan ${data.highlights.length} kandidat klip.`);
    } catch (e) { setNotice(e instanceof Error ? e.message : 'Analisis gagal.'); }
    finally { setBusy(false); }
  }
  return <main style={{maxWidth:1100,margin:'0 auto',padding:'28px 18px'}}>
    <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,flexWrap:'wrap',marginBottom:36}}>
      <div><div style={{fontSize:12,letterSpacing:4,color:'#bef264'}}>SHORT VIDEO STUDIO</div><h1 style={{fontSize:36,margin:'8px 0'}}>clippo<span style={{color:'#bef264'}}>.</span></h1></div>
      <label style={{background:'#bef264',color:'#111',padding:'12px 18px',borderRadius:12,fontWeight:700,cursor:'pointer'}}>＋ Import video<input hidden type="file" accept="video/*" onChange={e=>choose(e.target.files?.[0])}/></label>
    </header>
    <h2 style={{fontSize:28}}>Turn long videos into short clips.</h2><p style={{color:'#a1a1aa'}}>Upload a video, choose the moment, and let AI suggest highlights.</p>
    <section style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,320px),1fr))',gap:20,marginTop:24}}>
      <div style={{background:'#171923',border:'1px solid #303342',borderRadius:18,padding:18}}>
        <h3>Video preview</h3>
        {url ? <video ref={videoRef} src={url} controls onLoadedMetadata={e=>{setDuration(e.currentTarget.duration);setEnd(Math.min(15,e.currentTarget.duration));}} style={{width:'100%',maxHeight:460,background:'#000',borderRadius:12}}/> : <div style={{padding:'75px 12px',textAlign:'center',border:'1px dashed #555',borderRadius:12,color:'#a1a1aa'}}>Import a video to get started</div>}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginTop:18}}>
          <label style={{fontSize:13,color:'#aaa'}}>Start (seconds)<input type="number" min="0" max={duration||undefined} value={start} onChange={e=>setStart(Math.max(0,Number(e.target.value)))} style={field}/></label>
          <label style={{fontSize:13,color:'#aaa'}}>End (seconds)<input type="number" min="0" max={duration||undefined} value={end} onChange={e=>setEnd(Math.min(duration||Infinity,Math.max(0,Number(e.target.value))))} style={field}/></label>
        </div>
        <button style={button} disabled={!url} onClick={()=>addClip()}>＋ Add clip</button>
      </div>
      <div style={{display:'grid',gap:18,alignContent:'start'}}>
        <div style={{
  background:'#171923',
  border:'1px solid #303342',
  borderRadius:18,
  padding:18
}}>
  <div style={{
    display:'flex',
    justifyContent:'space-between',
    alignItems:'center',
    gap:10
  }}>
    <h3>✦ Gemini AI Connection</h3>

    <span style={{
      background:
        geminiStatus === 'active' ? '#14532d' :
        geminiStatus === 'checking' ? '#713f12' :
        '#7f1d1d',
      color:
        geminiStatus === 'active' ? '#86efac' :
        geminiStatus === 'checking' ? '#fde68a' :
        '#fecaca',
      padding:'6px 11px',
      borderRadius:20,
      fontSize:12,
      fontWeight:800
    }}>
      {geminiStatus === 'active' ? '● AKTIF' :
       geminiStatus === 'checking' ? '◌ MEMERIKSA' :
       geminiStatus === 'invalid' ? '✕ INVALID KEY' :
       geminiStatus === 'missing' ? '! BELUM DIATUR' :
       geminiStatus === 'quota' ? '! KUOTA' :
       '✕ ERROR'}
    </span>
  </div>

  <p style={{
    color: geminiStatus === 'active' ? '#86efac' : '#a1a1aa',
    fontSize:13,
    marginTop:10
  }}>
    {geminiMessage || 'Memeriksa layanan Gemini...'}
  </p>

  <button
    style={{
      ...button,
      background:'#303342',
      color:'white'
    }}
    disabled={geminiStatus === 'checking'}
    onClick={checkGemini}
  >
    {geminiStatus === 'checking'
      ? 'Checking...'
      : '↻ Test Connection'}
  </button>
</div>
        <div style={{background:'#171923',border:'1px solid #303342',borderRadius:18,padding:18}}>
          <h3>✦ AI highlight finder</h3><p style={{color:'#a1a1aa',lineHeight:1.6}}>Ask Gemini to find engaging moments, hooks, and useful explanations in your video.</p>
          <button style={button} disabled={!url||busy} onClick={findAI}>{busy?'Analyzing…':'✦ Find my best moments'}</button>
          <small style={{display:'block',color:'#777',marginTop:10}}>Requires GEMINI_API_KEY. Initial limit: 18 MB.</small>
        </div>
        <div style={{background:'#171923',border:'1px solid #303342',borderRadius:18,padding:18}}>
          <h3>Your clips ({clips.length})</h3>
          {clips.length ? clips.map(c=><div key={c.id} style={{display:'flex',justifyContent:'space-between',gap:10,padding:'12px 0',borderBottom:'1px solid #303342'}}><div><b>{c.title}</b><div style={{color:'#aaa',fontSize:12,marginTop:5}}>{time(c.start)} – {time(c.end)} · {c.source.toUpperCase()}</div></div><button onClick={()=>setClips(old=>old.filter(x=>x.id!==c.id))} style={{...smallButton,color:'#fca5a5'}}>Delete</button></div>) : <p style={{color:'#888'}}>No clips yet.</p>}
          <p style={{fontSize:12,color:'#777'}}>MP4 export will be added in the next milestone.</p>
        </div>
      </div>
    </section>
    {notice && <p role="status" style={{background:'#252b20',padding:14,borderRadius:10,color:'#d9f99d',marginTop:18}}>{notice}</p>}
    <footer style={{color:'#666',fontSize:12,marginTop:40,borderTop:'1px solid #303342',paddingTop:18}}>© 2026 Clippo Studio</footer>
  </main>;
}
const field: React.CSSProperties = {display:'block',width:'100%',padding:10,marginTop:7,background:'#0b0c10',border:'1px solid #414454',borderRadius:9,color:'white'};
const button: React.CSSProperties = {width:'100%',padding:13,marginTop:16,background:'#bef264',color:'#111',border:0,borderRadius:10,fontWeight:700,cursor:'pointer'};
const smallButton: React.CSSProperties = {background:'transparent',border:0,color:'#aaa',cursor:'pointer'};

// proto/ui.jsx — shared: cursor ctx, cursor render, nav (logo + 3 links), scene, footer, reveal, tweaks.

const { useState, useEffect, useRef, useContext, createContext, useMemo } = React;

const RouteCtx = createContext({ route: { name: 'home' }, go: () => {} });
const CursorCtx = createContext({ label: '', mode: 'default', setLabel: () => {}, setMode: () => {} });

function useCursorLabel(label, mode = 'default') {
  const { setLabel, setMode } = useContext(CursorCtx);
  return {
    onMouseEnter: () => { setLabel(/^(open|hover|view)(\s|→|$)/i.test(label || '') ? '' : label); setMode(mode); },
    onMouseLeave: () => { setLabel(''); setMode('default'); },
  };
}

// Row-level magnetic cursor: writes --mx/--my (% of row) and --mxn (-1..1 from center)
// directly onto the element via refs — no React state churn. Use in styles for
// spotlight gradients, translate, scale, etc. Pair with class="magnetic-row".
function useMagneticRow() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const xr = (e.clientX - r.left) / r.width;
      const yr = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', (xr * 100) + '%');
      el.style.setProperty('--my', (yr * 100) + '%');
      el.style.setProperty('--mxn', String((xr - 0.5) * 2));
      el.style.setProperty('--myn', String((yr - 0.5) * 2));
      el.style.setProperty('--mActive', '1');
    };
    const onLeave = () => {
      el.style.setProperty('--mxn', '0');
      el.style.setProperty('--myn', '0');
      el.style.setProperty('--mActive', '0');
    };
    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);
    return () => { el.removeEventListener('mousemove', onMove); el.removeEventListener('mouseleave', onLeave); };
  }, []);
  return ref;
}
window.useMagneticRow = useMagneticRow;

// ─── Responsive breakpoint hook — mobile ≤680, tablet ≤1024, else desktop ───
function useBP() {
  const get = () => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1200;
    return w <= 680 ? 'mobile' : w <= 1024 ? 'tablet' : 'desktop';
  };
  const [bp, setBp] = React.useState(get);
  React.useEffect(() => {
    const onR = () => setBp(get());
    window.addEventListener('resize', onR);
    return () => window.removeEventListener('resize', onR);
  }, []);
  return bp;
}
window.useBP = useBP;

// ─── Custom cursor ─────────────────────────────────────────
function Cursor() {
  const ref = useRef(null);
  const ringRef = useRef(null);
  const { label, mode } = useContext(CursorCtx);
  const pos = useRef({ x: -100, y: -100 });
  const ring = useRef({ x: -100, y: -100 });

  useEffect(() => {
    const onMove = (e) => { pos.current.x = e.clientX; pos.current.y = e.clientY; };
    window.addEventListener('mousemove', onMove);
    let raf;
    const loop = () => {
      ring.current.x += (pos.current.x - ring.current.x) * 0.22;
      ring.current.y += (pos.current.y - ring.current.y) * 0.22;
      if (ref.current)    ref.current.style.transform    = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0) translate(-50%,-50%)`;
      if (ringRef.current) ringRef.current.style.transform = `translate3d(${ring.current.x}px, ${ring.current.y}px, 0) translate(-50%,-50%)`;
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('mousemove', onMove); };
  }, []);

  const size = mode === 'link' ? 64 : mode === 'zoom' ? 72 : mode === 'hold' ? 90 : 22;

  return (
    <>
      <div ref={ringRef} className="cursor" style={{
        position: 'fixed', top: 0, left: 0, width: size, height: size,
        borderRadius: '50%', border: `1.5px solid var(--accent)`,
        pointerEvents: 'none', zIndex: 9999, transition: 'width .25s, height .25s',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'var(--mono)', fontSize: 14, color: 'var(--accent)',
        letterSpacing: 1, textTransform: 'uppercase', whiteSpace: 'nowrap',
        backdropFilter: mode !== 'default' ? 'blur(4px)' : 'none',
        background: mode !== 'default' ? 'rgba(217,162,74,0.08)' : 'transparent',
      }}>{label}</div>
      <div ref={ref} className="cursor" style={{
        position: 'fixed', top: 0, left: 0, width: 4, height: 4,
        borderRadius: '50%', background: 'var(--accent)',
        pointerEvents: 'none', zIndex: 10000,
      }} />
    </>
  );
}

// ─── Scene placeholder ─────────────────────────────────────
// Accepts (in priority order): vimeo > video > image > tone-gradient placeholder
// `vimeo` may be a Vimeo URL (https://vimeo.com/123456789) OR the bare ID ("123456789").
// Optionally pass `poster` (a local image path) — shows while the Vimeo iframe loads.
function vimeoIdFrom(v) {
  if (!v) return null;
  const s = String(v).trim();
  const m = s.match(/(?:vimeo\.com\/|video\/)?(\d{6,})/);
  return m ? m[1] : null;
}
function Scene({ tone = 'dusk', cap, tag, children, style = {}, interactive = false, onClick, label, image, video, vimeo, poster }) {
  const hover = useCursorLabel(label || (interactive ? 'view →' : ''), interactive ? 'zoom' : 'default');
  const vid = vimeoIdFrom(vimeo);
  const [imgFailed, setImgFailed] = React.useState(false);
  const [vidFailed, setVidFailed] = React.useState(false);
  const [postFailed, setPostFailed] = React.useState(false);
  const showImage = image && !imgFailed;
  const showVideo = video && !vidFailed;
  const showPoster = poster && !postFailed;
  const hasMedia = vid || showVideo || showImage;
  return (
    <div className="scene-surface" onClick={onClick} {...(interactive ? hover : {})}
      style={{
        position: 'relative', overflow: 'hidden',
        background: hasMedia ? '#0b0b0c' : (SCENES[tone] || SCENES.dusk),
        color: '#f2ede3', cursor: interactive ? 'none' : 'inherit', ...style,
      }}>
      {vid && (
        <>
          {showPoster && (
            <img src={poster} alt="" onError={() => setPostFailed(true)}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
          )}
          <iframe
            src={`https://player.vimeo.com/video/${vid}?background=1&autoplay=1&loop=1&muted=1&autopause=0&playsinline=1`}
            frameBorder="0" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen
            title={cap || `vimeo ${vid}`}
            style={{
              position: 'absolute', top: '50%', left: '50%',
              width: '177.78vh', height: '56.25vw',
              minWidth: '100%', minHeight: '100%',
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
            }} />
        </>
      )}
      {!vid && showVideo && (
        <TapVideo title={cap || 'Environment preview'} src={video} autoPlay loop muted playsInline onError={() => setVidFailed(true)}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      )}
      {!vid && !showVideo && showImage && (
        <img src={image} alt={cap || ''} onError={() => setImgFailed(true)}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      )}
      <div style={{ position: 'absolute', inset: 0,
        background: 'repeating-linear-gradient(180deg, rgba(255,255,255,0.015) 0 2px, transparent 2px 4px)',
        pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', inset: 0,
        boxShadow: 'inset 0 -60px 120px rgba(0,0,0,0.6), inset 0 60px 120px rgba(0,0,0,0.35)',
        pointerEvents: 'none' }} />
      {children}
      {cap && (
        <div style={{ position: 'absolute', left: 16, bottom: 14, right: 16,
          display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
          fontFamily: 'var(--mono)', fontSize: 13, letterSpacing: 0.5,
          color: 'rgba(255,255,255,0.78)', textTransform: 'uppercase', pointerEvents: 'none' }}>
          <span>▸ {cap}</span>
          {tag && <span style={{ color: 'rgba(255,255,255,0.55)' }}>{tag}</span>}
        </div>
      )}
    </div>
  );
}

// ─── Scroll-triggered reveal ───────────────────────────────
function Reveal({ children, delay = 0, y = 30, as: Tag = 'div', className, style = {} }) {
 return <Tag className={className} data-reveal="shown" data-scroll-reveal="" style={style}>{children}</Tag>;
}
function SiteScrollMotion({routeKey}){
 React.useEffect(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let frame=0;
  const page=document.querySelector('.site-page');if(!page)return;
  // Animate content groups, not sticky containers or moving carousel cards.
  const candidates=[...page.querySelectorAll('[data-reveal],section,.home-intro,.ongoing-section,.home-projects,.radar-section h2,.radar-item,.cinema-track,.favourites-heading,.favourites-stage,.contact-layout>div')];
  const nodes=candidates.filter(el=>!el.closest('.scroll-favourites,.focus-scroll-track,.portrait-studies,.rana-production-map')&&!el.matches('.home-projects,.radar-section')&&!el.querySelector('[data-reveal],.radar-item,.cinema-track'));
  const previous=[...page.querySelectorAll('[data-scroll-reveal]')];previous.forEach(el=>{el.removeAttribute('data-scroll-reveal');el.style.removeProperty('--reveal-opacity');el.style.removeProperty('--reveal-y');el.style.removeProperty('--reveal-x');el.style.removeProperty('--reveal-scale');});
  nodes.forEach((el,i)=>{
   el.setAttribute('data-scroll-reveal','');
   const image=el.matches('.cinema-track,.favourites-stage')||!!el.querySelector('img,video');
   const compact=el.matches('.radar-item')||el.getBoundingClientRect().height<200;
   el.dataset.revealMotion=image?'image':compact?'detail':'editorial';

     el.dataset.revealOrder=el.matches('.radar-item')?String([...el.parentElement.children].indexOf(el)%3):'0';
  });
  const update=()=>{frame=0;nodes.forEach(el=>{
   const rect=el.getBoundingClientRect();
   const oldY=parseFloat(el.style.getPropertyValue('--reveal-y'))||0;
   const oldScale=parseFloat(el.style.getPropertyValue('--reveal-scale'))||1;
   const top=rect.top-oldY-(el.offsetHeight*(1-oldScale)/2);
   const stagger=Number(el.dataset.revealOrder)*18;
   const p=reduced.matches?1:Math.max(0,Math.min(1,(innerHeight-top-18-stagger)/(innerHeight*.55)));
   const ease=p*p*(3-2*p),remaining=1-ease;
   const kind=el.dataset.revealMotion;
   el.style.setProperty('--reveal-opacity',String(.12+.88*ease));
   el.style.setProperty('--reveal-x','0px');
   el.style.setProperty('--reveal-y',`${remaining*(kind==='image'?36:kind==='detail'?28:56)}px`);
   el.style.setProperty('--reveal-scale',String(kind==='image'?.90+.10*ease:1));
  });};
  const tick=()=>{if(!frame)frame=requestAnimationFrame(update);};
  const focus=e=>{const el=e.target.closest('[data-scroll-reveal]');if(el){el.style.setProperty('--reveal-opacity','1');el.style.setProperty('--reveal-y','0px');el.style.setProperty('--reveal-x','0px');el.style.setProperty('--reveal-scale','1');}};
  page.addEventListener('focusin',focus);window.addEventListener('scroll',tick,{passive:true});window.addEventListener('resize',tick);reduced.addEventListener('change',tick);update();
  return()=>{cancelAnimationFrame(frame);page.removeEventListener('focusin',focus);window.removeEventListener('scroll',tick);window.removeEventListener('resize',tick);reduced.removeEventListener('change',tick);};
 },[routeKey]);return null;
}

// ─── Nav (logo only · larger) ──────────────────────────────
function Nav() {
  const { route, go } = useContext(RouteCtx);
  const bp = useBP();
  const navRef=React.useRef(null),activeItem=React.useRef(null),logoAnimations=React.useRef([]);
  const settleItem=()=>{if(activeItem.current){activeItem.current.style.setProperty('--nav-item-x','0px');activeItem.current.style.setProperty('--nav-item-y','0px');activeItem.current=null}};
  const settleNav=()=>{settleItem();navRef.current?.style.setProperty('--nav-x','0px');navRef.current?.style.setProperty('--nav-y','0px')};
  React.useEffect(()=>()=>logoAnimations.current.forEach(a=>a.cancel()),[]);
  React.useEffect(()=>{settleNav()},[route.name]);
  const floatNav=e=>{
    if(!matchMedia('(hover:hover) and (pointer:fine)').matches||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    const bar=navRef.current,r=bar.getBoundingClientRect();
    bar.style.setProperty('--nav-x',Math.max(-3,Math.min(3,(e.clientX-r.left-r.width/2)/r.width*6))+'px');
    bar.style.setProperty('--nav-y',Math.max(-1.5,Math.min(1.5,(e.clientY-r.top-r.height/2)/r.height*3))+'px');
    const item=e.target.closest('.nav-brand,.nav-menu-item');
    if(activeItem.current!==item){settleItem();activeItem.current=item}
    if(item){const b=item.getBoundingClientRect();item.style.setProperty('--nav-item-x',Math.max(-2.5,Math.min(2.5,(e.clientX-b.left-b.width/2)/b.width*5))+'px');item.style.setProperty('--nav-item-y',(Math.max(-1,Math.min(1,(e.clientY-b.top-b.height/2)/b.height*2))-1.5)+'px')}
  };
  const goHome=()=>{
    logoAnimations.current.forEach(a=>a.cancel());
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
      const gold=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
      logoAnimations.current=[...navRef.current.querySelectorAll('.nav-logo-corner')].map((el,i)=>{
        const x=i%2?1:-1,y=i<2?-1:1;
        return el.animate([{transform:'translate(0,0)',filter:'drop-shadow(0 0 0 transparent)'},{offset:.32,transform:`translate(${x*3}px,${y*3}px)`,filter:`drop-shadow(0 0 4px ${gold}) drop-shadow(0 0 7px ${gold}88)`},{transform:'translate(0,0)',filter:'drop-shadow(0 0 0 transparent)'}],{duration:680,easing:'cubic-bezier(.16,1,.3,1)'});
      });
    }
    if(route.name==='home')window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
    else go({name:'home'});
  };
  const onHome = route.name === 'home';
  const [shown, setShown] = React.useState(!onHome);
  React.useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (onHome) { setShown(y > 40 && y < window.innerHeight * 1.5); return; }
      setShown(y < window.innerHeight * 0.9);
      last = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [onHome]);
  const items = [
    { k: 'work',    l: 'Work' },
    { k: 'about',   l: 'About' },
    { k: 'contact', l: 'Contact' },
  ];
  return (
    <React.Fragment>
    <div className="site-nav" ref={navRef} onPointerLeave={settleNav} style={{
      display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', flexWrap: 'nowrap',
      padding: bp === 'mobile' ? '6px 16px' : 'clamp(6px,1.5vw,8px) var(--pad)',
      fontFamily: 'var(--mono)', fontSize: bp === 'mobile' ? 13 : 14, letterSpacing: bp === 'mobile' ? 0.8 : 1.5,
      height: bp === 'mobile' ? 56 : 'clamp(64px, 11vw, 93px)',
      textTransform: 'uppercase', color: 'var(--dim)',
      position: onHome ? 'fixed' : 'relative',
      top: 0, left: 0, right: 0,
      transform: (onHome && !shown) ? 'translateY(-100%)' : 'translateY(0)',
      opacity: (onHome && !shown) ? 0 : 1,
      transition: 'transform .5s cubic-bezier(.4,0,.2,1), opacity .4s ease',
      pointerEvents: (onHome && !shown) ? 'none' : 'auto',
      zIndex: 50,
      background: 'linear-gradient(180deg, rgba(30,44,58,0.72) 0%, rgba(16,22,30,0.62) 55%, rgba(10,12,15,0.5) 100%)',
      backdropFilter: 'blur(18px) saturate(140%)', WebkitBackdropFilter: 'blur(18px) saturate(140%)',
      borderBottom: 'none',
      boxShadow: '0 1px 0 rgba(115,194,251,0.06) inset, 0 18px 40px -28px rgba(115,194,251,0.5)',
    }}>
      <button type="button" className="nav-brand" {...useCursorLabel('home', 'link')} onClick={goHome} aria-label="Go to homepage">
        <span className="nav-logo" aria-hidden="true"><span className="nav-logo-mark nav-logo-core"/>{['tl','tr','bl','br'].map(c=><span key={c} className={'nav-logo-corner corner-'+c}><span className="nav-logo-mark"/></span>)}</span>
      </button>
      <div style={{ display: 'flex', gap: bp === 'mobile' ? 10 : 'clamp(10px, 2.2vw, 28px)', borderRadius: 175, flexShrink: 0 }}>
        {items.map((i) => (
          <NavLink key={i.k} className="nav-menu-item" href={i.href||'#/'+i.k} target={i.href?'_blank':undefined} rel={i.href?'noopener noreferrer':undefined} onClick={i.href?undefined:() => go({ name: i.k })}
            style={{ color: route.name === i.k ? 'var(--accent)' : 'var(--lab-ink,#f2ede3)',
              borderBottom: route.name === i.k ? `1px solid var(--accent)` : 'none', paddingBottom: 2, whiteSpace: 'nowrap' }}>
            {i.l}
          </NavLink>
        ))}
      </div>
      {bp !== 'mobile' ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 16, color: 'var(--lab-ink,#f2ede3)' }}>
          <span className="online-text" style={{ display: 'inline-flex', alignItems: 'center' }}><span className="online-dot" />open</span>
        </div>
      ) : <div />}
    </div>
    </React.Fragment>
  );
}

function NavLink({ children, onClick, style = {}, cursorLabel, href, target, rel, className }) {
  const text = typeof children === 'string' ? children : '';
  const hover = useCursorLabel(cursorLabel ?? text, 'link');
  if (href) return <a {...hover} className={className} href={href} target={target} rel={rel} onClick={onClick} style={{ cursor: 'none', color: 'inherit', textDecoration: 'none', ...style }}>{children}</a>;
  return (
    <span {...hover} className={className} onClick={onClick} style={{ cursor: 'none', ...style }}>{children}</span>
  );
}

// ─── Footer ────────────────────────────────────────────────
function Footer() {
  const { route, go } = useContext(RouteCtx);
  const pages = [
    { k: 'home',    l: 'Home' },
    { k: 'work',    l: 'Work' },
    { k: 'about',   l: 'About' },
    { k: 'contact', l: 'Contact' },
  ];
  return (
    <footer className="site-footer" style={{
      fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--dim)', letterSpacing: 1, textTransform: 'uppercase',
    }}>
      <nav aria-label="Footer navigation" style={{ display: 'flex', gap: 'clamp(14px,3vw,32px)', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', padding: 'clamp(16px,3vw,22px) var(--pad)', borderBottom: 'none' }}>
        {pages.map((p) => (
          <NavLink key={p.k} href={'#/'+p.k} onClick={(event) => {event.preventDefault();go({ name: p.k })}}
            style={{ color: route.name === p.k ? 'var(--accent)' : 'var(--dim)',
              borderBottom: route.name === p.k ? `1px solid var(--accent)` : 'none', paddingBottom: 2 }}>
            {p.l}
          </NavLink>
        ))}
        <button className="footer-back-top" type="button" onClick={() => window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})} style={{font:'inherit',fontSize:11,letterSpacing:1,textTransform:'uppercase',color:'var(--special)',background:'linear-gradient(140deg,#ffffff0c,transparent)',border:'1px solid var(--special)',borderRadius:999,padding:'11px 18px',minHeight:44,cursor:'pointer',boxShadow:'inset 0 1px #ffffff25,0 6px 18px #0003'}}>Back to top</button>
      </nav>
      <div style={{
        display: 'grid', gridTemplateColumns: useBP() === 'mobile' ? '1fr' : 'repeat(3, 1fr)',
        gap: 'clamp(12px,3vw,24px)', alignItems: 'center', padding: 'clamp(14px,3vw,20px) var(--pad)',
        textAlign: useBP() === 'mobile' ? 'center' : 'left',
      }}>
        <span>Kiran Banda · © 2026</span>
        <NavLink href="mailto:bandakirankumar03@gmail.com" style={{ textAlign: 'center', display: 'block' }}>bandakirankumar03@gmail.com</NavLink>
        <div style={{ display: 'flex', gap: 'clamp(12px,3vw,22px)', justifyContent: useBP() === 'mobile' ? 'center' : 'flex-end', flexWrap: 'wrap' }}>
          {['LinkedIn', 'Polycam'].map((s) => (
            <NavLink key={s} href={s === 'LinkedIn' ? 'https://www.linkedin.com/in/kiran-kumar-banda' : s === 'Polycam' ? 'https://poly.cam/@kiranBanda03' : undefined} target="_blank" rel="noopener noreferrer">{s}</NavLink>
          ))}
        </div>
      </div>
    </footer>
  );
}

Object.assign(window, {
  RouteCtx, CursorCtx, useCursorLabel, Cursor, Scene, Reveal, Nav, NavLink, Footer, vimeoIdFrom,
});

// Media surfaces are their own playback controls; no visible play/pause labels.
function FilmSeekBar({current,duration,onSeek,title}){
 const ready=Number.isFinite(duration)&&duration>0,value=ready?Math.max(0,Math.min(duration,current||0)):0;
 const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 return <input className="film-seek-dot" type="range" min="0" max={ready?duration:1} step="0.05" disabled={!ready} value={value} aria-label={'Seek '+title} aria-valuetext={clock(value)+' of '+clock(ready?duration:0)} style={{'--seek-progress':(ready?value/duration*100:0)+'%'}} onPointerDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()} onChange={e=>onSeek(+e.target.value)}/>;
}
function NativeVideoSeek({videoRef,title,onReplay}){
 const [time,setTime]=React.useState(0),[duration,setDuration]=React.useState(0);
 React.useEffect(()=>{const v=videoRef.current;if(!v)return;const read=()=>{setTime(v.currentTime||0);setDuration(Number.isFinite(v.duration)?v.duration:0)};read();const events=['loadedmetadata','durationchange','timeupdate','seeked','emptied'];events.forEach(name=>v.addEventListener(name,read));return()=>events.forEach(name=>v.removeEventListener(name,read))},[videoRef]);
 const seek=seconds=>{const v=videoRef.current;if(!v||!Number.isFinite(v.duration))return;const replay=v.ended;v.currentTime=Math.min(seconds,v.duration);setTime(seconds);if(replay&&seconds<v.duration){onReplay?.();v.play().catch(()=>{})}};
 return <FilmSeekBar current={time} duration={duration} onSeek={seek} title={title}/>;
}
function TapVideo({title='Video', onLoadedMetadata, style, priority=false, seekable=false, ...props}) {
  const ref=React.useRef(null), surface=React.useRef(null), manual=React.useRef(false);
  const [playing,setPlaying]=React.useState(false);
  React.useEffect(()=>{
    const video=ref.current;let visible=false;
    video.defaultMuted=true;video.muted=true;video.playsInline=true;
    const play=()=>{if(visible&&!manual.current&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches)video.play().catch(()=>{});};
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(visible&&!manual.current&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches) play();
      else video.pause();
    },{threshold:.25});
    const visibility=()=>{if(document.hidden)video.pause();else play()};
    observer.observe(video);video.addEventListener('loadeddata',play);video.addEventListener('canplay',play);window.addEventListener('pageshow',play);document.addEventListener('visibilitychange',visibility);document.addEventListener('pointerdown',play,{passive:true});
    return()=>{observer.disconnect();video.removeEventListener('loadeddata',play);video.removeEventListener('canplay',play);window.removeEventListener('pageshow',play);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('pointerdown',play);video.pause()};
  },[props.src]);
  const toggle=()=>{const video=ref.current;manual.current=!video.paused;if(video.paused)video.play().catch(()=>{});else video.pause();};
  const media=<video {...props} ref={ref} autoPlay={priority?!matchMedia('(prefers-reduced-motion: reduce)').matches:props.autoPlay} muted loop playsInline preload={priority?'auto':'metadata'} controls={false} disablePictureInPicture={priority} role="button" tabIndex={0}
    aria-label={`${playing?'Pause':'Play'} ${title}`} aria-pressed={playing} onClick={e=>{e.stopPropagation();toggle();}}
    onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();toggle();}}}
    onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onLoadedMetadata={onLoadedMetadata} style={{...style,cursor:'pointer'}}/>;
  return seekable?<div ref={surface} className="seek-video" style={style}>{media}<VideoFullscreenButton surface={surface} video={ref} title={title}/><NativeVideoSeek videoRef={ref} title={title} onReplay={()=>{manual.current=false}}/></div>:media;
}

let vimeoSdkPromise;
function loadVimeoSdk(){
  if(window.Vimeo?.Player)return Promise.resolve(window.Vimeo);
  if(!vimeoSdkPromise)vimeoSdkPromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://player.vimeo.com/api/player.js';script.onload=()=>resolve(window.Vimeo);script.onerror=()=>{vimeoSdkPromise=null;reject(new Error('Vimeo player unavailable'));};document.head.appendChild(script);});
  return vimeoSdkPromise;
}
function TapVimeo({id,title='Film',style}){
  const frame=React.useRef(null),surface=React.useRef(null),player=React.useRef(null),manual=React.useRef(false);
  const [playing,setPlaying]=React.useState(false),[muted,setMuted]=React.useState(true),[failed,setFailed]=React.useState(false);
  const [time,setTime]=React.useState(0),[duration,setDuration]=React.useState(0);
  React.useEffect(()=>{
    let disposed=false,observer;
    loadVimeoSdk().then(Vimeo=>{if(disposed)return;const instance=new Vimeo.Player(frame.current);player.current=instance;
      instance.on('play',()=>{if(manual.current){instance.pause().catch(()=>{});return;}setPlaying(true);});instance.on('pause',()=>setPlaying(false));
      instance.on('timeupdate',data=>{if(!disposed){setTime(data.seconds);setDuration(data.duration)}});
      instance.ready().then(()=>{if(disposed)return;instance.getDuration().then(seconds=>{if(!disposed)setDuration(seconds)}).catch(()=>{});observer=new IntersectionObserver(([entry])=>{
        if(entry.isIntersecting&&!manual.current&&!matchMedia('(prefers-reduced-motion: reduce)').matches)instance.play().catch(()=>{});else instance.pause().catch(()=>{});
      },{threshold:.25});observer.observe(surface.current);}).catch(()=>{if(!disposed)setFailed(true);});
    }).catch(()=>{if(!disposed)setFailed(true);});
    return()=>{disposed=true;observer?.disconnect();if(player.current){player.current.off('play');player.current.off('pause');player.current.off('timeupdate');player.current=null;}};
  },[id]);
  const toggle=async()=>{const instance=player.current;if(!instance)return;manual.current=playing;try{await(playing?instance.pause():instance.play());}catch{setFailed(true);}};
  const toggleSound=async()=>{try{await player.current.setMuted(!muted);setMuted(!muted);}catch{}};
  return <div ref={surface} className="tap-vimeo" style={{position:'relative',width:'100%',height:'100%',...style}}>
    <iframe ref={frame} src={`https://player.vimeo.com/video/${id}?controls=0&title=0&byline=0&portrait=0&playsinline=1&muted=1&loop=1`} title={title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen loading="lazy" style={{position:'absolute',inset:0,width:'100%',height:'100%',border:0,pointerEvents:'none'}}/>
    <button type="button" onClick={toggle} aria-label={`${playing?'Pause':'Play'} ${title}`} aria-pressed={playing} style={{position:'absolute',inset:0,width:'100%',height:'100%',padding:0,border:0,background:'transparent',cursor:'pointer'}}/>
    <button type="button" onClick={toggleSound} aria-label={muted?'Unmute film':'Mute film'} style={{position:'absolute',bottom:12,right:12,border:0,borderRadius:'50%',width:44,height:44,background:'#111b',color:'#fff',cursor:'pointer'}}>{muted?'🔇':'🔊'}</button>
    <VideoFullscreenButton surface={surface} player={player} title={title}/>
    <FilmSeekBar current={time} duration={duration} title={title} onSeek={seconds=>{const instance=player.current;if(!instance)return;const replay=time>=duration-.1;setTime(seconds);instance.setCurrentTime(seconds).then(()=>{if(replay&&seconds<duration){manual.current=false;instance.play().catch(()=>{})}}).catch(()=>{})}}/>
    {failed&&<a href={`https://vimeo.com/${id}`} target="_blank" rel="noopener noreferrer" style={{position:'absolute',bottom:16,left:16,color:'#fff'}}>Watch on Vimeo ↗</a>}
  </div>;
}

Object.assign(window, { TapVideo, TapVimeo });


function jumpToProjectFilm(selector){
 const target=document.querySelector(selector);
 if(target){target.style.scrollMarginTop='90px';target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});}
}

function ComparisonWipeControl({value,onChange,...props}){
 const gesture=React.useRef(null);
 const update=(e)=>{const r=e.currentTarget.getBoundingClientRect();onChange(Math.round(Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100))));};
 return <div {...props} role="slider" tabIndex={0} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-orientation="horizontal" data-comparison-wipe="true"
 style={{position:'absolute',inset:0,width:'100%',height:'100%',zIndex:4,opacity:0,cursor:'ew-resize',touchAction:'pan-y'}}
 onPointerDown={e=>{if(e.button!==0)return;gesture.current={x:e.clientX,y:e.clientY,id:e.pointerId,horizontal:e.pointerType!=='touch'};if(e.pointerType!=='touch'){e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.focus({preventScroll:true});update(e);}}}
 onPointerMove={e=>{const g=gesture.current;if(!g||g.id!==e.pointerId)return;if(!g.horizontal){const dx=Math.abs(e.clientX-g.x),dy=Math.abs(e.clientY-g.y);if(dy>dx&&dy>6){gesture.current=null;return;}if(dx<7||dx<=dy)return;g.horizontal=true;e.currentTarget.setPointerCapture(e.pointerId);}if(e.cancelable)e.preventDefault();update(e);}}
 onPointerUp={()=>{gesture.current=null;}} onPointerCancel={()=>{gesture.current=null;}}
 onKeyDown={e=>{let next;if(e.key==='ArrowLeft')next=value-2;else if(e.key==='ArrowRight')next=value+2;else if(e.key==='Home')next=0;else if(e.key==='End')next=100;else return;e.preventDefault();e.stopPropagation();onChange(Math.max(0,Math.min(100,next)));}}/>;
}


function VideoFullscreenButton({surface,video,player,title}){
 const [full,setFull]=React.useState(false);
 React.useEffect(()=>{const sync=()=>setFull(document.fullscreenElement===surface.current||document.webkitFullscreenElement===surface.current);document.addEventListener('fullscreenchange',sync);document.addEventListener('webkitfullscreenchange',sync);return()=>{document.removeEventListener('fullscreenchange',sync);document.removeEventListener('webkitfullscreenchange',sync)}},[]);
 const toggle=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.webkitFullscreenElement)document.webkitExitFullscreen();else if(surface.current?.requestFullscreen)await surface.current.requestFullscreen();else if(surface.current?.webkitRequestFullscreen)surface.current.webkitRequestFullscreen();else if(video?.current?.webkitEnterFullscreen)video.current.webkitEnterFullscreen();else if(player?.current?.requestFullscreen)await player.current.requestFullscreen();}catch{}
 };
 return <button type="button" className="video-fullscreen-control" onClick={e=>{e.stopPropagation();toggle()}} aria-label={(full?'Exit full screen for ':'Expand ')+title+(full?'':' to full screen')} aria-pressed={full}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d={full?'M4 8h4V4m8 0v4h4M4 16h4v4m8 0v-4h4':'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4'}/></svg></button>;
}

const EXTREME_MOTION_PRESETS=[['cinema','Cinema','Soft camera drift · continuous fades'],['depth','Depth','Spatial layers · 3D entrances'],['kinetic','Kinetic','Fast cuts · directional motion']];
function ExtremeMotionPreview({routeKey}){
 const params=new URLSearchParams(location.search),preview=params.get('motionPreview')==='1',enabled=params.get('motionPreview')!=='0';
 const [preset,setPreset]=React.useState(()=>preview&&EXTREME_MOTION_PRESETS.some(x=>x[0]===params.get('motion'))?params.get('motion'):'cinema'),[collapsed,setCollapsed]=React.useState(params.get('motionClean')==='1'),[glass,setGlass]=React.useState(params.get('glassPreview')!=='0');
 React.useLayoutEffect(()=>{
  if(!enabled)return;
  const html=document.documentElement,page=document.querySelector('.site-page');if(!page)return;
  html.dataset.motionPreview=preset;const media=matchMedia('(prefers-reduced-motion:reduce)');
  const selector='[data-reveal],.home-intro-title,.ongoing-card,.rn-body>section,.practice-section,.practice-section>header,.lens-group,.learning-hover,.hobby-accordion,.contact-layout>div,.capture-to-stage,.rana-journey,.ru-chapter,.rpd-category,.rpd-heading,.rn-film-collection,.rpm-heading,.project-cover .pc-story,.portrait-scene-copy,.home-contact-teaser,.discovery-index,.discovery-visual';
  const exclusions='.home-reel,.scroll-favourites,.focus-scroll-track,.rpm-graph,.portrait-studies,.chapter-guide,dialog';
  const guarded='.rp-wipe,.ru-reveal-frame,[role="slider"],.rpm-graph,.rn-map,.journey-original-loop,.seek-video,.tap-vimeo,.hobby-accordion,.lens-group,.cts-viewer,.rn-stage-worlds,iframe';
  const units=new Map(),visible=new Set(),wordSpans=[],headings=new Set();let disposed=false,frame=0,measureFrame=0,lastY=scrollY,lastTime=performance.now(),speed=0,settle=0;
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const topOf=el=>{let y=0;for(let n=el;n;n=n.offsetParent)y+=n.offsetTop;return y};
  const words=heading=>{
   if(headings.has(heading)||heading.closest(exclusions)||heading.closest('button,a'))return;
   headings.add(heading);heading.dataset.dmHeading='';let index=0;
   const walker=document.createTreeWalker(heading,NodeFilter.SHOW_TEXT),texts=[];while(walker.nextNode())texts.push(walker.currentNode);
   texts.forEach(node=>{if(!node.textContent.trim())return;const fragment=document.createDocumentFragment();node.textContent.split(/(\s+)/).forEach(token=>{if(!token)return;if(/^\s+$/.test(token)){fragment.appendChild(document.createTextNode(token));return}const span=document.createElement('span');span.className='dm-word';span.style.setProperty('--dm-i',String(index++%18));span.textContent=token;wordSpans.push(span);fragment.appendChild(span)});node.replaceWith(fragment)});
  };
  const observer=new IntersectionObserver(entries=>{for(const e of entries){const unit=units.get(e.target);if(!unit)continue;if(e.isIntersecting){visible.add(unit);unit.el.classList.add('dm-visible')}else{visible.delete(unit);unit.el.classList.remove('dm-visible')}}schedule()}, {rootMargin:'200px 0px 240px'});
  const measure=()=>{measureFrame=0;units.forEach(u=>{u.top=topOf(u.el);u.height=u.el.offsetHeight;u.guarded=u.protected||u.height>innerHeight*1.5;u.el.dataset.dmUnit=u.guarded?'protected':u.el.querySelector('img,video')?'media':'copy'});schedule()};
  const register=()=>{
   const candidates=[...page.querySelectorAll(selector)].filter(el=>!el.closest(exclusions)&&!el.matches('.home-intro')&&!el.querySelector(selector));
   candidates.forEach(el=>{if(units.has(el))return;const u={el,top:topOf(el),height:el.offsetHeight,index:units.size,protected:el.matches(guarded)||!!el.querySelector(guarded),guarded:false};u.guarded=u.protected||u.height>innerHeight*1.5;units.set(el,u);el.dataset.dmUnit=u.guarded?'protected':el.querySelector('img,video')?'media':'copy';observer.observe(el);if(el.matches('h2,.home-intro-title'))words(el);el.querySelectorAll('h2').forEach(words)});
   scheduleMeasure();
  };
  const paint=(u,p,velocity)=>{
   const e=preset==='cinema'?1-Math.pow(1-p,3):preset==='depth'?1-Math.pow(1-p,2):p,r=1-e,side=u.index%2?1:-1,mobile=innerWidth<760,amount=mobile?.5:1;
   let x=0,y=0,rx=0,ry=0,rz=0,skew=0,scale=1,blur=0,opacity=1,clip='inset(0%)';
   if(!media.matches){
    if(u.guarded){const safe=1-Math.pow(1-p,3);y=(1-safe)*24;opacity=.45+.55*safe}
    else if(preset==='cinema'){const image=u.el.dataset.dmUnit==='media';const drift=image?clamp((u.top-scrollY+u.height/2)/innerHeight-.5,-.6,.6)*8*e:0;y=r*46*amount+drift;scale=image?.975+.025*e:1;opacity=.38+.62*e;clip='none'}
    else if(preset==='depth'){x=side*r*150*amount;y=r*160*amount;rx=r*32*amount;ry=side*r*28*amount;rz=side*r*4;scale=.68+.32*e;opacity=.16+.84*e}
    else{ x=side*r*220*amount;y=r*100*amount;rz=side*r*4;skew=-velocity*(mobile?.5:1.3);scale=.9+.1*e;opacity=.2+.8*e;const edge=clamp(e*1.08)*100,tail=clamp(e*1.08+.08)*100;clip=side>0?`polygon(0 0,${edge}% 0,${tail}% 100%,0 100%)`:`polygon(${100-edge}% 0,100% 0,100% 100%,${100-tail}% 100%)`}
   }
   u.el.style.setProperty('--dm-transform',`perspective(1400px) translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) skewY(${skew.toFixed(2)}deg) scale(${scale.toFixed(4)})`);
   u.el.style.setProperty('--dm-opacity',opacity.toFixed(4));u.el.style.setProperty('--dm-filter',blur>.1?'blur('+blur.toFixed(2)+'px)':'none');u.el.style.setProperty('--dm-clip',clip);u.el.style.setProperty('--dm-progress',String(media.matches?1:e));
  };
  const update=now=>{
   frame=0;if(disposed)return;const y=scrollY,dt=Math.max(8,now-lastTime),raw=clamp((y-lastY)/dt/3,-1,1);speed=speed*.64+raw*.36;lastY=y;lastTime=now;
   const h=innerHeight;visible.forEach(u=>{if(!u.el.isConnected)return;const p=u.el.contains(document.activeElement)?1:clamp((h-(u.top-y)-24)/(h*.78));paint(u,p,speed)});
   html.style.setProperty('--dm-hero',String(clamp(y/(h*.62))));html.style.setProperty('--dm-speed',String(Math.abs(speed)));html.style.setProperty('--dm-page',String(y/Math.max(1,document.documentElement.scrollHeight-h)));
   if(Math.abs(speed)>.004&&settle++<35)frame=requestAnimationFrame(update);else settle=0;
  };
  function schedule(){if(!frame&&!disposed){settle=0;frame=requestAnimationFrame(update)}}
  function scheduleMeasure(){if(!measureFrame&&!disposed)measureFrame=requestAnimationFrame(measure)}
  const focus=e=>{const el=e.target.closest('[data-dm-unit]');const u=units.get(el);if(u)paint(u,1,0)};
  register();const resize=new ResizeObserver(scheduleMeasure);resize.observe(page);
  const mutations=new MutationObserver(records=>{if(records.some(r=>!r.target.closest?.('[data-dm-heading]')&&(r.addedNodes.length||r.removedNodes.length))){units.forEach((u,el)=>{if(!el.isConnected){observer.unobserve(el);visible.delete(u);units.delete(el)}});register()}});mutations.observe(page,{childList:true,subtree:true});
  document.fonts?.ready.then(()=>{if(!disposed)scheduleMeasure()});window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',scheduleMeasure);page.addEventListener('focusin',focus);media.addEventListener('change',scheduleMeasure);
  return()=>{disposed=true;cancelAnimationFrame(frame);cancelAnimationFrame(measureFrame);observer.disconnect();resize.disconnect();mutations.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',scheduleMeasure);page.removeEventListener('focusin',focus);media.removeEventListener('change',scheduleMeasure);units.forEach(u=>{delete u.el.dataset.dmUnit;u.el.classList.remove('dm-visible');['--dm-transform','--dm-opacity','--dm-filter','--dm-clip','--dm-progress'].forEach(p=>u.el.style.removeProperty(p))});wordSpans.forEach(span=>{if(span.parentNode)span.replaceWith(document.createTextNode(span.textContent))});headings.forEach(el=>{delete el.dataset.dmHeading;el.normalize()});delete html.dataset.motionPreview;['--dm-hero','--dm-speed','--dm-page'].forEach(p=>html.style.removeProperty(p));};
 },[enabled,preset,routeKey]);
 if(!enabled)return null;
 const choose=value=>{setPreset(value);const url=new URL(location.href);url.searchParams.set('motion',value);history.replaceState(null,'',url)};
 const original=()=>{const url=new URL(location.href);['motionPreview','motion','motionClean','glassPreview'].forEach(k=>url.searchParams.delete(k));url.searchParams.set('motionPreview','0');location.href=url.href};
 return ReactDOM.createPortal(<><LiquidGlassPreview enabled={glass} routeKey={routeKey}/><div className="dm-edge-progress" aria-hidden="true"/><div className="dm-cinema-matte" aria-hidden="true"/>{preview&&<aside className={'dm-review'+(collapsed?' is-collapsed':'')} aria-label="Motion preview choices">{collapsed?<button type="button" onClick={()=>setCollapsed(false)}>Motion options</button>:<><div className="dm-choice-row" role="group" aria-label="Motion direction">{EXTREME_MOTION_PRESETS.map(([id,name,detail])=><button key={id} type="button" aria-pressed={preset===id} title={detail} onClick={()=>choose(id)}>{name}</button>)}</div><div className="dm-review-foot"><span>Preview only</span><button type="button" aria-pressed={glass} onClick={()=>{const value=!glass;setGlass(value);const url=new URL(location.href);url.searchParams.set('glassPreview',value?'1':'0');history.replaceState(null,'',url)}}>Glass</button><button type="button" onClick={()=>scrollTo({top:0,behavior:'instant'})}>Replay</button><button type="button" onClick={original}>Original</button><button type="button" onClick={()=>setCollapsed(true)}>Hide</button></div></>}</aside>}</>,document.body);
}

function LiquidGlassPreview({enabled,routeKey}){
 React.useLayoutEffect(()=>{
  if(!enabled)return;
  const html=document.documentElement;html.dataset.liquidGlass='true';
  const selectors='.site-nav,.dm-review,.ongoing-card,.rpm-node,.lens-surface,.hobby-expand-frame,.ws-focus-stage,.favourite-photo,.discovery-visual,.cts-tabs button,.rn-film-tabs button,.ru-tabs button,.journey-cities button,.orbit-tool,.focus-explore';
  const fine=matchMedia('(hover:hover) and (pointer:fine)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');let frame=0,active=null,pending=null;
  const paint=()=>{frame=0;if(!pending)return;const {el,x,y}=pending;if(active&&active!==el)active.style.setProperty('--lg-power','0');active=el;el.style.setProperty('--lg-x',x+'%');el.style.setProperty('--lg-y',y+'%');el.style.setProperty('--lg-power','1')};
  const move=e=>{if(!fine.matches||reduced.matches)return;const el=e.target.closest(selectors);if(!el){release();return}const r=el.getBoundingClientRect();pending={el,x:Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100)),y:Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100))};if(!frame)frame=requestAnimationFrame(paint)};
  const release=()=>{cancelAnimationFrame(frame);frame=0;pending=null;if(active)active.style.setProperty('--lg-power','0');active=null};
  document.addEventListener('pointermove',move,{passive:true});window.addEventListener('blur',release);window.addEventListener('scroll',release,{passive:true});
  return()=>{release();delete html.dataset.liquidGlass;document.removeEventListener('pointermove',move);window.removeEventListener('blur',release);window.removeEventListener('scroll',release)};
 },[enabled,routeKey]);return null;
}

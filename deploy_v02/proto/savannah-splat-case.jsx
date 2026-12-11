function SavannahSplatCase({p,prev,next,go}){
 const stages=[['Frame preparation','AI-assisted extraction from video, then image selection.'],['Alignment','Solve camera positions from the selected images.'],['Splat training','Train the captured scene as 3D Gaussian splats.'],['Cleanup','Refine the capture and remove unwanted splats.'],['Unreal Engine','Bring the cleaned scene into the real-time environment.'],['Virtual production','Test the environment for use on an LED stage.']];
 return <div className="case-cinematic savannah-study">
  <style>{`
   .savannah-study .pc-image img{object-position:58% 50%}
   .savannah-study .pc-story h1{font-size:clamp(46px,6vw,96px);max-width:22ch}
   .savannah-study .project-tool-mark:has(>span:first-child){width:auto;max-width:100%}
   .savannah-body{padding:clamp(32px,5vw,64px) var(--pad);max-width:1680px;margin:auto}
   .savannah-now{display:grid;grid-template-columns:1.2fr 1fr;gap:clamp(28px,6vw,80px);align-items:center;margin-bottom:clamp(44px,6vw,80px)}
   .savannah-body h2{font:400 clamp(38px,4.5vw,64px)/1.1 var(--serif);letter-spacing:-.035em;margin:16px 0}
   .savannah-body h2 em{color:var(--accent)}
   .savannah-body p{font:15px/1.75 var(--sans,Arial,sans-serif);color:var(--dim);max-width:57ch;margin:0}
   .savannah-status{font:12px var(--mono);letter-spacing:1px;color:var(--accent);text-transform:uppercase}
   .savannah-status:before{content:'';display:inline-block;width:7px;height:7px;background:var(--accent);border-radius:50%;margin-right:10px}
   .savannah-capture{padding:26px 30px;border:1px solid var(--hair);border-radius:18px;background:linear-gradient(135deg,#ffffff0a,transparent);box-shadow:inset 0 1px #ffffff20,0 18px 38px -24px #000c}
   .savannah-capture strong{display:block;font:400 clamp(44px,5vw,70px)/1.1 var(--serif);color:var(--special);margin-bottom:10px}
   .savannah-progress{height:3px;background:var(--hair);border-radius:3px;margin:20px 0 12px;overflow:hidden}.savannah-progress span{display:block;width:20%;height:100%;background:var(--special)}
   .savannah-pipeline{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-top:28px}
   .savannah-step{padding:24px;border:1px solid var(--hair);border-radius:16px;background:linear-gradient(140deg,#8db7b60b,transparent);transition:transform .4s,border-color .4s;min-width:0}
   .savannah-step:nth-child(3){border-color:var(--special)}
   .savannah-training-note{margin-top:24px!important;color:var(--special)!important;font-family:var(--mono)!important;font-size:13px!important}
   .savannah-step h3{font:400 24px/1.15 var(--serif);color:var(--ink);margin:0 0 12px}
   .savannah-step p{font-size:14px}
   .savannah-step span{display:block;font:11px var(--mono);color:var(--special);margin-top:18px;text-transform:uppercase;letter-spacing:1px}
   @media(hover:hover) and (prefers-reduced-motion:no-preference){.savannah-step:hover{transform:translateY(-4px);border-color:var(--accent)}}
   @media(max-width:760px){.savannah-now{grid-template-columns:1fr}.savannah-pipeline{grid-template-columns:repeat(2,minmax(0,1fr))}.savannah-step{padding:20px}.savannah-step h3{font-size:22px}}
   @media(max-width:380px){.savannah-pipeline{grid-template-columns:1fr}}
  `}</style>
  <ProjectCover p={p} description="Savannah, Georgia — a personal Gaussian splatting study for Unreal and virtual production."/>
  <main className="savannah-body">
   <section className="savannah-now" aria-labelledby="savannah-now-title">
    <div><span className="savannah-status">In progress · Personal research</span><h2 id="savannah-now-title">From a real place.<br/><em>Into real time.</em></h2><p>I captured a factory area in Savannah, Georgia, to explore 3D Gaussian splatting for Unreal. I’m testing AI-assisted frame extraction from video as part of the image preparation workflow.</p></div>
    <div className="savannah-capture"><strong>~1,500</strong><p>Images captured on location.</p><div className="savannah-progress" role="progressbar" aria-label="3DGS study progress" aria-valuenow={20} aria-valuemin={0} aria-valuemax={100}><span/></div><p>20% · Splat training in progress.</p></div>
   </section>
   <section aria-labelledby="savannah-pipeline-title"><h2 id="savannah-pipeline-title">The pipeline <em>in progress.</em></h2><p>From captured images to a virtual production test.</p><div className="savannah-pipeline">{stages.map(([title,description],i)=><article className="savannah-step" key={title}><h3>{title}</h3><p>{description}</p><span>{i<2?'Complete':i===2?'Training now':'Planned'}</span></article>)}</div><p className="savannah-training-note">Splats are training now.</p></section>
  </main>
  <CaseFooterNav p={p} prev={prev} next={next} go={go}/>
 </div>;
}

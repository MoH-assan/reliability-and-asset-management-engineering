const failTimes=[25,75,100,150,175,225,275,325,400,500];
const fleetN=failTimes.length;
const qs=id=>document.getElementById(id); const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function summaryAt(t){const failed=failTimes.filter(x=>x<=t).length,working=fleetN-failed,newf=t===0?0:failTimes.filter(x=>x>t-25&&x<=t).length;return{failed,working,newf}}
function svgBase(svg,w=900,h=360,opt){opt=opt||{};svg.innerHTML='';svg.setAttribute('viewBox','0 0 '+w+' '+h);const NS='http://www.w3.org/2000/svg';function el(tag,attrs={},text=''){const e=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined&&text!=='')e.textContent=text;svg.appendChild(e);return e}const m={l:opt.l||72,r:opt.r||20,t:opt.t||16,b:opt.b||56},pw=w-m.l-m.r,ph=h-m.t-m.b;for(let i=0;i<=4;i++){const y=m.t+ph*i/4;el('line',{x1:m.l,x2:w-m.r,y1:y,y2:y,class:'gridline'})}el('line',{x1:m.l,x2:w-m.r,y1:h-m.b,y2:h-m.b,class:'axis'});el('line',{x1:m.l,x2:m.l,y1:m.t,y2:h-m.b,class:'axis'});return{el,m,pw,ph,w,h}}
function axisTitles(ctx,xLabel,yLabel,size){const fs=size||12;const {el,m,pw,ph,h}=ctx;const yb=size?h-14:h-9;const xb=size?22:16;if(xLabel)el('text',{x:m.l+pw/2,y:yb,'text-anchor':'middle',fill:'#405264','font-size':fs,'font-weight':size?700:400},xLabel);if(yLabel){const cy=m.t+ph/2;el('text',{x:xb,y:cy,'text-anchor':'middle',fill:'#405264','font-size':fs,'font-weight':size?700:400,transform:'rotate(-90 '+xb+' '+cy+')'},yLabel)}}
function xTickLabels(ctx,xs,values){const {el,h,m}=ctx;values.forEach(x=>el('text',{x:xs(x),y:h-m.b+18,'text-anchor':'middle',fill:'#667788','font-size':11},String(x)))}
function pathFrom(points,xscale,yscale){return points.map((p,i)=>(i?'L':'M')+xscale(p[0]).toFixed(1)+','+yscale(p[1]).toFixed(1)).join(' ')}
// fleet
let fleetTimer=null;
function renderFleet(){const t=+qs('fleetTime').value,s=summaryAt(t);qs('fleetTimeLabel').textContent=t+' h';qs('fleetWorking').textContent=s.working;qs('fleetNew').textContent=s.newf;qs('fleetFailed').textContent=s.failed;qs('fleetR').textContent=(s.working/fleetN).toFixed(2);const svg=qs('fleetTrajChart'),ns='http://www.w3.org/2000/svg';svg.innerHTML='';const W=920,H=560,m={l:100,r:36,t:16,b:58};svg.setAttribute('viewBox','0 0 '+W+' '+H);const pw=W-m.l-m.r,ph=H-m.t-m.b;const xs=x=>m.l+x/500*pw;const rowGap=ph/fleetN;const yHigh=i=>m.t+i*rowGap+rowGap*0.28;const yLow=i=>m.t+i*rowGap+rowGap*0.78;const make=(tag,attrs,text)=>{const e=document.createElementNS(ns,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(text!==undefined)e.textContent=text;svg.appendChild(e);return e};
for(const x of [0,100,200,300,400,500]){make('line',{x1:xs(x),x2:xs(x),y1:m.t,y2:H-m.b,stroke:'#e7eef5','stroke-width':1});make('text',{x:xs(x),y:H-m.b+18,'text-anchor':'middle',fill:'#667788','font-size':'12'},String(x))}
make('line',{x1:m.l,x2:W-m.r,y1:H-m.b,y2:H-m.b,class:'axis'});make('text',{x:m.l+(W-m.l-m.r)/2,y:H-10,'text-anchor':'middle',fill:'#405264','font-size':'13'},'elapsed time (h)');const yMid=m.t+(H-m.t-m.b)/2;make('text',{x:18,y:yMid,'text-anchor':'middle',fill:'#405264','font-size':'13',transform:'rotate(-90 18 '+yMid+')'},'pump');
failTimes.forEach((ft,i)=>{const yh=yHigh(i),yl=yLow(i),yc=(yh+yl)/2;make('line',{x1:m.l,x2:W-m.r,y1:yc,y2:yc,class:'trace-baseline'});make('text',{x:m.l-12,y:yc+4,'text-anchor':'end',class:'trace-label'},'Pump '+(i+1));const x0=xs(0),xc=xs(Math.min(t,ft)),xf=xs(ft),xt=xs(t);if(t<ft){make('path',{d:`M ${x0} ${yh} L ${xt} ${yh}`,class:'trace-stroke current'});make('circle',{cx:xt,cy:yh,r:3.5,fill:'#e09134'});}else{make('path',{d:`M ${x0} ${yh} L ${xf} ${yh}`,class:'trace-stroke'});make('line',{x1:xf,x2:xf,y1:yh,y2:yl,class:'trace-drop'});make('path',{d:`M ${xf} ${yl} L ${xt} ${yl}`,class:'trace-stroke failed'});make('circle',{cx:xt,cy:yl,r:3.5,fill:'#be4748'});}make('text',{x:W-m.r-4,y:yc+4,'text-anchor':'end',class:'trace-text'},`t${String(i+1).replace(/[0-9]/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d])} = ${ft} h`)});
const body=qs('fleetSummaryBody');body.innerHTML='';for(let tt=0;tt<=t;tt+=25){const q=summaryAt(tt);const tr=document.createElement('tr');tr.innerHTML='<td>'+tt+'</td><td>'+q.newf+'</td><td>'+q.failed+'</td><td>'+q.working+'</td>';body.appendChild(tr)}}
qs('fleetTime').oninput=renderFleet;qs('fleetPrev').onclick=()=>{qs('fleetTime').value=Math.max(0,+qs('fleetTime').value-25);renderFleet()};qs('fleetNext').onclick=()=>{qs('fleetTime').value=Math.min(500,+qs('fleetTime').value+25);renderFleet()};qs('fleetReset').onclick=()=>{qs('fleetTime').value=0;clearInterval(fleetTimer);fleetTimer=null;qs('fleetPlay').textContent='Play';renderFleet()};qs('fleetPlay').onclick=()=>{if(fleetTimer){clearInterval(fleetTimer);fleetTimer=null;qs('fleetPlay').textContent='Play';return}qs('fleetPlay').textContent='Pause';fleetTimer=setInterval(()=>{let t=+qs('fleetTime').value;if(t>=500){clearInterval(fleetTimer);fleetTimer=null;qs('fleetPlay').textContent='Play';return}qs('fleetTime').value=t+25;renderFleet()},650)};
// life data
const lifeBody=qs('lifeDataBody');failTimes.forEach((f,i)=>{const tr=document.createElement('tr');tr.innerHTML='<td>Pump '+(i+1)+'</td><td>'+f+'</td>';lifeBody.appendChild(tr)});const relAlign={w:900,h:420,l:96,r:28,b:56};
function drawSnapshot(svg,t){const ns='http://www.w3.org/2000/svg';const W=relAlign.w,H=relAlign.h,m={l:relAlign.l,r:relAlign.r,t:16,b:relAlign.b};svg.innerHTML='';svg.setAttribute('viewBox','0 0 '+W+' '+H);const pw=W-m.l-m.r,ph=H-m.t-m.b,xs=x=>m.l+x/500*pw,gap=ph/fleetN;const el=(tag,attrs,text)=>{const e=document.createElementNS(ns,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(text!==undefined)e.textContent=text;svg.appendChild(e);return e};el('line',{x1:m.l,x2:W-m.r,y1:H-m.b,y2:H-m.b,class:'axis'});[0,100,200,300,400,500].forEach(x=>el('line',{x1:xs(x),x2:xs(x),y1:m.t,y2:H-m.b,stroke:'#e7eef5','stroke-width':1}));const ctx={el,m,pw,ph,w:W,h:H};xTickLabels(ctx,xs,[0,100,200,300,400,500]);axisTitles(ctx,'elapsed time (h)','pump');el('line',{x1:xs(t),x2:xs(t),y1:m.t,y2:H-m.b,class:'cursor'});failTimes.forEach((ft,i)=>{const y=m.t+i*gap+gap*0.55;el('text',{x:m.l-8,y:y+4,'text-anchor':'end',fill:'#405264','font-size':11},'P'+(i+1));el('line',{x1:xs(0),x2:xs(Math.min(ft,t)),y1:y,y2:y,stroke:'#2f66b0','stroke-width':3});if(ft<=t){el('line',{x1:xs(ft),x2:xs(t),y1:y,y2:y,stroke:'#be4748','stroke-width':3});el('circle',{cx:xs(t),cy:y,r:3.4,fill:'#be4748'})}else el('circle',{cx:xs(t),cy:y,r:3.4,fill:'#388856'})});}

function renderReliability(){const t=+qs('relTime').value,su=summaryAt(t),surv=failTimes.filter(x=>x>t),fail=failTimes.filter(x=>x<=t);qs('relTimeLabel').textContent=t+' h';qs('relSurvive').textContent=su.working;qs('relFailed').textContent=su.failed;qs('relR').textContent=(su.working/fleetN).toFixed(2);qs('relF').textContent=(su.failed/fleetN).toFixed(2);qs('relSurvivorSet').innerHTML='t<sub>i</sub> &gt; '+t+': {'+surv.join(', ')+'}';qs('relFailedSet').innerHTML='t<sub>i</sub> ≤ '+t+': {'+fail.join(', ')+'}';qs('relCountEq').textContent=su.working+' / '+fleetN+' = '+(su.working/fleetN).toFixed(2);qs('relFailEq').textContent=su.failed+' / '+fleetN+' = '+(su.failed/fleetN).toFixed(2);drawSnapshot(qs('relSnapshot'),t);const svg=qs('relChart'),ctx=svgBase(svg,relAlign.w,relAlign.h,{l:relAlign.l,r:relAlign.r,t:36,b:relAlign.b}),{el,m,pw,ph,w,h}=ctx;const xs=x=>m.l+x/500*pw,ys=y=>m.t+(1-y)*ph;const pts=[];for(let tt=0;tt<=500;tt+=25)pts.push([tt,summaryAt(tt).working/fleetN]);el('path',{d:pathFrom(pts,xs,ys),class:'chartline'});const fpts=pts.map(p=>[p[0],1-p[1]]);el('path',{d:pathFrom(fpts,xs,ys),class:'chartline red'});el('line',{x1:xs(t),x2:xs(t),y1:m.t,y2:m.t+ph,class:'cursor'});xTickLabels(ctx,xs,[0,100,200,300,400,500]);for(const yy of [0,.25,.5,.75,1])el('text',{x:m.l-8,y:ys(yy)+4,'text-anchor':'end',fill:'#667788','font-size':11},yy.toFixed(2));el('text',{x:m.l+pw-130,y:22,fill:'#2f66b0','font-size':13,'font-weight':'700'},'R̂(t)');el('text',{x:m.l+pw-68,y:22,fill:'#be4748','font-size':13,'font-weight':'700'},'F̂(t)');axisTitles(ctx,'elapsed time t (h)','fraction')}
qs('relTime').oninput=renderReliability;
// hazard
function drawHazFleet(svg,t,dt){const ctx=svgBase(svg,660,430,{t:34}),{el,m,pw,ph}=ctx,xs=x=>m.l+x/500*pw,gap=ph/fleetN;failTimes.forEach((ft,i)=>{const y=m.t+i*gap+gap*.45,eligible=ft>t,next=ft>t&&ft<=t+dt;el('text',{x:m.l-10,y:y+4,'text-anchor':'end',fill:eligible?'#405264':'#9aa8b5','font-size':11},'P'+(i+1));el('line',{x1:m.l,x2:m.l+pw,y1:y,y2:y,stroke:'#eef2f5','stroke-width':1});if(!eligible){el('line',{x1:xs(0),x2:xs(Math.min(ft,t)),y1:y,y2:y,stroke:'#be4748','stroke-opacity':.28,'stroke-width':4});el('circle',{cx:xs(ft),cy:y,r:3.5,fill:'#be4748','fill-opacity':.28});}else{el('line',{x1:xs(0),x2:xs(t),y1:y,y2:y,stroke:'#388856','stroke-width':4});el('circle',{cx:xs(t),cy:y,r:4,fill:next?'#e09134':'#388856'});}});el('line',{x1:xs(t),x2:xs(t),y1:m.t,y2:m.t+ph,stroke:'#e09134','stroke-width':2,'stroke-dasharray':'5 4'});el('text',{x:xs(t)+(t>400?-4:4),y:m.t-9,'text-anchor':t>400?'end':'start',fill:'#80510c','font-size':11},'condition at ξ = '+t+' h');xTickLabels(ctx,xs,[0,100,200,300,400,500]);axisTitles(ctx,'elapsed time (h)','pump')}
function drawHazSubset(svg,t,dt){const surv=failTimes.map((ft,i)=>({ft,i})).filter(o=>o.ft>t),ctx=svgBase(svg,660,430,{t:26,r:83}),{el,m,pw,ph,h}=ctx,x0=m.l+28,x1=m.l+pw-28,gap=ph/Math.max(surv.length,1);el('line',{x1:x0,x2:x0,y1:m.t,y2:m.t+ph,stroke:'#e09134','stroke-width':2,'stroke-dasharray':'5 4'});el('line',{x1:x1,x2:x1,y1:m.t,y2:m.t+ph,stroke:'#e09134','stroke-width':2,'stroke-dasharray':'5 4'});el('text',{x:x0,y:m.t-7,'text-anchor':'middle',fill:'#80510c','font-size':11},'ξ');el('text',{x:x1,y:m.t-7,'text-anchor':'middle',fill:'#80510c','font-size':11},'ξ + Δξ');surv.forEach((o,j)=>{const y=m.t+j*gap+gap*.5,next=o.ft<=t+dt;el('text',{x:x0-12,y:y+4,'text-anchor':'end',fill:'#405264','font-size':11},'P'+(o.i+1));el('line',{x1:x0,x2:x1,y1:y,y2:y,stroke:next?'#e09134':'#388856','stroke-width':5,'stroke-linecap':'round'});if(next){el('line',{x1:x1,x2:x1,y1:y-9,y2:y+9,stroke:'#be4748','stroke-width':3});el('text',{x:x1+8,y:y+4,fill:'#be4748','font-size':11},'fails');}else el('text',{x:x1+8,y:y+4,fill:'#388856','font-size':11},'survives step');});el('text',{x:(x0+x1)/2,y:h-12,'text-anchor':'middle',fill:'#405264','font-size':12},'one step, Δξ = '+dt+' h')}
function renderHazard(){const t=+qs('hazTime').value,dt=25;qs('hazTimeLabel').textContent=t+' h';const surv=failTimes.filter(x=>x>t).length,next=failTimes.filter(x=>x>t&&x<=Math.min(500,t+dt)).length,p=surv?next/surv:0,h=surv?next/(surv*dt):0;qs('hazSurvive').textContent=surv;qs('hazNext').textContent=next;qs('hazProb').textContent=p.toFixed(3);qs('hazRate').textContent=h.toFixed(5);qs('hazCondEq').textContent='conditional failure probability = '+next+' / '+surv+' = '+p.toFixed(3);qs('hazRateEq').textContent='λ('+t+') ≈ '+p.toFixed(3)+' / 25 h = '+h.toFixed(5)+' h⁻¹';drawHazFleet(qs('hazFleetChart'),t,dt);drawHazSubset(qs('hazSubsetChart'),t,dt)} qs('hazTime').oninput=renderHazard;
// synchronized reliability evolution
let evoTimer=null;
function finiteHazardAt(t){if(t>=500)return null;const surv=failTimes.filter(x=>x>t).length,next=failTimes.filter(x=>x>t&&x<=Math.min(500,t+25)).length;return surv?next/(surv*25):null}
function drawEvoTraj(svg,t){const ctx=svgBase(svg,660,430),{el,m,pw,ph}=ctx,xs=x=>m.l+x/500*pw,gap=ph/fleetN;failTimes.forEach((ft,i)=>{const yh=m.t+i*gap+gap*.28,yl=m.t+i*gap+gap*.72;el('text',{x:m.l-8,y:(yh+yl)/2+4,'text-anchor':'end',fill:'#405264','font-size':10},'P'+(i+1));el('line',{x1:m.l,x2:m.l+pw,y1:(yh+yl)/2,y2:(yh+yl)/2,stroke:'#eef2f5','stroke-width':1});if(t<ft){el('line',{x1:xs(0),x2:xs(t),y1:yh,y2:yh,stroke:'#2f66b0','stroke-width':3});}else{el('line',{x1:xs(0),x2:xs(ft),y1:yh,y2:yh,stroke:'#2f66b0','stroke-width':3});el('line',{x1:xs(ft),x2:xs(ft),y1:yh,y2:yl,stroke:'#be4748','stroke-width':3});el('line',{x1:xs(ft),x2:xs(t),y1:yl,y2:yl,stroke:'#be4748','stroke-width':3});}});el('line',{x1:xs(t),x2:xs(t),y1:m.t,y2:m.t+ph,class:'cursor'});xTickLabels(ctx,xs,[0,100,200,300,400,500]);axisTitles(ctx,'elapsed time (h)','pump')}
function drawEvoRF(svg,t){const ctx=svgBase(svg,660,440,{t:34}),{el,m,pw,ph}=ctx,xs=x=>m.l+x/500*pw,ys=y=>m.t+(1-y)*ph;const pts=[];for(let tt=0;tt<=t;tt+=25)pts.push([tt,summaryAt(tt).working/fleetN]);const fpts=pts.map(p=>[p[0],1-p[1]]);if(pts.length){el('path',{d:pathFrom(pts,xs,ys),class:'chartline'});el('path',{d:pathFrom(fpts,xs,ys),class:'chartline red'});}el('line',{x1:xs(t),x2:xs(t),y1:m.t,y2:m.t+ph,class:'cursor'});xTickLabels(ctx,xs,[0,100,200,300,400,500]);for(const y of [0,.5,1])el('text',{x:m.l-8,y:ys(y)+4,'text-anchor':'end',fill:'#667788','font-size':11},y.toFixed(1));el('text',{x:m.l+pw-120,y:18,fill:'#2f66b0','font-size':13,'font-weight':'700'},'R̂(t)');el('text',{x:m.l+pw-58,y:18,fill:'#be4748','font-size':13,'font-weight':'700'},'F̂(t)');axisTitles(ctx,'elapsed time t (h)','fraction')}
function drawEvoHaz(svg,t){const ctx=svgBase(svg,660,430),{el,m,pw,ph}=ctx,xs=x=>m.l+x/500*pw,ys=y=>m.t+ph-(y/.042)*ph;for(let tt=0;tt<=Math.min(t,475);tt+=25){const h=finiteHazardAt(tt)||0;el('line',{x1:xs(tt),x2:xs(tt),y1:ys(0),y2:ys(h),stroke:'#388856','stroke-width':4});}el('line',{x1:xs(t),x2:xs(t),y1:m.t,y2:m.t+ph,class:'cursor'});xTickLabels(ctx,xs,[0,100,200,300,400,500]);for(const y of [0,.01,.02,.03,.04])el('text',{x:m.l-8,y:ys(y)+4,'text-anchor':'end',fill:'#667788','font-size':11},y.toFixed(2));axisTitles(ctx,'elapsed time (h)','hazard (1/h)')}

function drawObservedHist(svg,times,tNow){
  const observed=times.filter(x=>Number.isFinite(x)&&x<=tNow);
  const W=700,H=470;
  const ctx=svgBase(svg,W,H,{l:124,b:78,t:30,r:22});
  const {el,m,pw,ph,w,h}=ctx;
  const nBins=5,binW=100,xmax=500;
  const xs=x=>m.l+(Math.max(0,Math.min(xmax,x))/xmax)*pw;
  const base=h-m.b;
  const binOf=ft=>{
    if(!(ft>0))return 0;
    let b=Math.ceil(ft/binW)-1;
    if(b<0)b=0;
    if(b>=nBins)b=nBins-1;
    return b;
  };
  const counts=Array(nBins).fill(0);
  observed.forEach(ft=>{counts[binOf(ft)]+=1;});
  const maxCount=Math.max(3,...counts);
  const topPad=22;
  const plotTop=m.t+topPad;
  const plotH=Math.max(40,base-plotTop);
  const slot=plotH/maxCount;
  const binPx=pw/nBins;
  const r=Math.max(3.6,Math.min(binPx*0.20,slot*0.26));
  for(let b=0;b<nBins;b++){
    const x0=xs(b*binW),x1=xs((b+1)*binW);
    el('rect',{x:x0,y:plotTop,width:Math.max(x1-x0,0),height:base-plotTop,fill:b%2?'#f7fbfe':'#eaf3fa',stroke:'#a9bed6','stroke-width':1});
  }
  el('line',{x1:m.l,x2:w-m.r,y1:base,y2:base,stroke:'#667788','stroke-width':1.2});
  if(observed.length){
    const mean=observed.reduce((a,b)=>a+b,0)/observed.length;
    const x=xs(mean);
    el('line',{x1:x,x2:x,y1:plotTop,y2:base,stroke:'#6b4c9a','stroke-width':2.2,'stroke-dasharray':'5 3'});
    const anchor=x>m.l+pw*0.62?'end':'start';
    const tx=anchor==='end'?x-6:x+6;
    el('text',{x:tx,y:m.t+13,fill:'#6b4c9a','font-size':12,'font-weight':'700','text-anchor':anchor,stroke:'#ffffff','stroke-width':3,'paint-order':'stroke'},'mean '+mean.toFixed(0)+' h');
  }
  const placed=Array(nBins).fill(0);
  observed.forEach(ft=>{
    const b=binOf(ft);
    placed[b]+=1;
    const cx=(xs(b*binW)+xs((b+1)*binW))/2;
    const cy=base-(placed[b]-0.5)*slot;
    el('circle',{cx,cy,r,fill:'#2f66b0',stroke:'#ffffff','stroke-width':1.4});
  });
  for(let x=0;x<=xmax;x+=binW){
    el('text',{x:xs(x),y:h-m.b+22,'text-anchor':'middle',fill:'#405264','font-size':15},String(x));
  }
  for(let c=0;c<=maxCount;c++){
    const y=base-(c/maxCount)*plotH;
    el('line',{x1:m.l-4,x2:m.l,y1:y,y2:y,stroke:'#667788','stroke-width':1});
    el('text',{x:m.l-10,y:y+5,'text-anchor':'end',fill:'#405264','font-size':15},String(c));
  }
  axisTitles(ctx,'time (h)','number of failures',17);
}
function renderEvolution(){const t=+qs('evoTime').value,su=summaryAt(t),h=finiteHazardAt(t);qs('evoTimeLabel').textContent=t+' hr';qs('evoUp').textContent=su.working;qs('evoR').textContent=(su.working/fleetN).toFixed(2);qs('evoF').textContent=(su.failed/fleetN).toFixed(2);qs('evoHaz').textContent=h===null?'—':h.toFixed(4);drawEvoTraj(qs('evoTraj'),t);drawEvoRF(qs('evoRF'),t);drawEvoHaz(qs('evoHazChart'),t);drawObservedHist(qs('evoHist'),failTimes,t)}
qs('evoTime').oninput=renderEvolution;
qs('evoReset').onclick=()=>{qs('evoTime').value=0;clearInterval(evoTimer);evoTimer=null;qs('evoPlay').textContent='Play';renderEvolution()};
qs('evoPlay').onclick=()=>{if(evoTimer){clearInterval(evoTimer);evoTimer=null;qs('evoPlay').textContent='Play';return}qs('evoPlay').textContent='Pause';evoTimer=setInterval(()=>{let t=+qs('evoTime').value;if(t>=500){clearInterval(evoTimer);evoTimer=null;qs('evoPlay').textContent='Play';return}qs('evoTime').value=t+25;renderEvolution()},650)};

// gamma function
function gamma(z){const p=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];if(z<0.5)return Math.PI/(Math.sin(Math.PI*z)*gamma(1-z));z-=1;let x=p[0];for(let i=1;i<p.length;i++)x+=p[i]/(z+i);const t=z+7.5;return Math.sqrt(2*Math.PI)*Math.pow(t,z+0.5)*Math.exp(-t)*x}
function weibullR(t,b,e){return Math.exp(-Math.pow(t/e,b))} function weibullH(t,b,e){if(t<=0)return b<1?Infinity:b===1?1/e:0;return b/e*Math.pow(t/e,b-1)}
function lineChart(svg,func,xmax,ymax,cursor=null,shade=false,xLabel='',yLabel=''){const ctx=svgBase(svg,640,380,{l:96,b:70,t:16,r:16});const {el,m,pw,ph,h}=ctx;const xs=x=>m.l+x/xmax*pw,ys=y=>m.t+ph-clamp(y/ymax,0,1)*ph;let pts=[];for(let i=0;i<=160;i++){const x=xmax*i/160,y=func(x);if(Number.isFinite(y))pts.push([x,Math.min(Math.max(y,0),ymax)])}if(shade&&pts.length){const poly=[[0,0],...pts,[xmax,0]].map(pt=>xs(pt[0])+','+ys(pt[1])).join(' ');el('polygon',{points:poly,class:'shade'})}if(pts.length)el('path',{d:pathFrom(pts,xs,ys),class:'chartline'});if(cursor!==null)el('line',{x1:xs(cursor),x2:xs(cursor),y1:m.t,y2:h-m.b,class:'cursor'});[0,xmax/2,xmax].forEach(xx=>el('text',{x:xs(xx),y:h-m.b+20,'text-anchor':'middle',fill:'#405264','font-size':13},String(Math.round(xx))));const yfmt=v=>ymax>=10?v.toFixed(1):ymax>=1?v.toFixed(2):v.toFixed(3);[0,ymax/2,ymax].forEach(yv=>el('text',{x:m.l-8,y:ys(yv)+4,'text-anchor':'end',fill:'#405264','font-size':13},yfmt(yv)));axisTitles(ctx,xLabel,yLabel,14)}
function weibullFdens(t,b,e){if(t<=0)return b<1?Infinity:(b===1?1/e:0);const z=t/e;return (b/e)*Math.pow(z,b-1)*Math.exp(-Math.pow(z,b))}
function renderWeibull(){const b=+qs('wbBeta').value,e=+qs('wbEta').value,tt=+qs('wbT').value;qs('wbBetaLabel').textContent=b.toFixed(1);qs('wbEtaLabel').textContent=e+' h';qs('wbTLabel').textContent=tt+' h';const r=weibullR(tt,b,e),f=1-r,h=weibullH(tt,b,e),mu=e*gamma(1+1/b);qs('wbR').textContent=r.toFixed(3);qs('wbF').textContent=f.toFixed(3);qs('wbH').textContent=Number.isFinite(h)?h.toFixed(4):'∞';qs('wbMean').textContent=mu.toFixed(0);const xmax=Math.max(1200,e*2.5);const xStart=b<0.98?Math.max(xmax*0.02,1):0;const finiteMax=fn=>{let m=0;for(let i=0;i<=160;i++){const y=fn(xmax*i/160);if(Number.isFinite(y)&&y>m)m=y}return Math.max(m*1.12,1e-4)};const hFn=x=>x<=xStart?NaN:weibullH(x,b,e);const fFn=x=>x<=xStart?NaN:weibullFdens(x,b,e);lineChart(qs('wbRChart'),x=>weibullR(x,b,e),xmax,1,tt,false,'time (h)','reliability');lineChart(qs('wbHChart'),hFn,xmax,finiteMax(hFn),tt,false,'time (h)','hazard per hour');lineChart(qs('wbFChart'),fFn,xmax,finiteMax(fFn),tt,false,'time (h)','density per hour');qs('wbInterpret').innerHTML=b<.95?'<b>β &lt; 1:</b> hazard decreases with age. Reliability and density move with that same β.':b<1.05?'<b>β = 1:</b> hazard is constant. This is the exponential special case.':'<b>β &gt; 1:</b> hazard increases with age. Reliability and density move with that same β.'}
['wbBeta','wbEta','wbT'].forEach(id=>qs(id).oninput=renderWeibull);
// lifecycle
const segments=[['up',0,150],['down',150,166],['up',166,346],['down',346,350],['up',350,470],['down',470,478],['up',478,678],['down',678,690]];let lifeTimer=null;
function buildTrack(elid,cursor=true){const el=qs(elid);el.innerHTML='';segments.forEach(s=>{const d=document.createElement('div');d.className='seg '+s[0];d.style.left=(s[1]/690*100)+'%';d.style.width=((s[2]-s[1])/690*100)+'%';d.title=(s[0]==='up'?'Up':'Down')+' '+s[1]+'–'+s[2]+' h';el.appendChild(d)});if(cursor){const c=document.createElement('div');c.className='time-cursor';c.id=elid+'Cursor';el.appendChild(c)}}
function renderLifecycle(){const t=+qs('lifeTime').value;qs('lifeTimeLabel').textContent=t+' h';let seg=segments.find(s=>t>=s[1]&&t<(s[2]))||segments[segments.length-1];qs('lifeState').textContent=seg[0]==='up'?'UP':'DOWN';qs('lifeState').style.color=seg[0]==='up'?'var(--green)':'var(--red)';qs('lifeStateAge').textContent=(t-seg[1])+' h';qs('lifeFailures').textContent=segments.filter(s=>s[0]==='down'&&s[1]<=t).length;qs('lifeRepairs').textContent=segments.filter(s=>s[0]==='down'&&s[2]<=t).length;const c=qs('lifeTrackCursor');c.style.left=(t/690*100)+'%'}
qs('lifeTime').oninput=renderLifecycle;qs('lifeReset').onclick=()=>{qs('lifeTime').value=0;clearInterval(lifeTimer);lifeTimer=null;qs('lifePlay').textContent='Play';renderLifecycle()};qs('lifePlay').onclick=()=>{if(lifeTimer){clearInterval(lifeTimer);lifeTimer=null;qs('lifePlay').textContent='Play';return}qs('lifePlay').textContent='Pause';lifeTimer=setInterval(()=>{let t=+qs('lifeTime').value;if(t>=690){clearInterval(lifeTimer);lifeTimer=null;qs('lifePlay').textContent='Play';return}qs('lifeTime').value=Math.min(690,t+5);renderLifecycle()},80)};
// maintainability
const repairs=[16,4,8,12];function renderMaint(){const t=+qs('maintTime').value,n=repairs.filter(x=>x<=t).length;qs('maintTimeLabel').textContent=t+' h';qs('maintDone').textContent=n+' / '+repairs.length;qs('maintM').textContent=(n/repairs.length).toFixed(2);const svg=qs('maintChart'),{el,m,pw,ph}=svgBase(svg,600,310),xs=x=>m.l+x/20*pw,ys=y=>m.t+(1-y)*ph;const pts=[[0,0]];for(let x=1;x<=20;x++)pts.push([x,repairs.filter(r=>r<=x).length/repairs.length]);el('path',{d:pathFrom(pts,xs,ys),class:'chartline'});el('line',{x1:xs(t),x2:xs(t),y1:m.t,y2:m.t+ph,class:'cursor'});for(const x of [0,4,8,12,16,20])el('text',{x:xs(x),y:295,'text-anchor':'middle',fill:'#667788','font-size':10},x)} qs('maintTime').oninput=renderMaint;
// availability
function calcAvail(t){let up=0,down=0;segments.forEach(s=>{const ov=Math.max(0,Math.min(t,s[2])-s[1]);if(s[0]==='up')up+=ov;else down+=ov});return{up,down,a:up/(up+down)}}
function renderAvail(){const t=+qs('availTime').value,q=calcAvail(t);qs('availTimeLabel').textContent=t+' h';qs('availUp').textContent=q.up.toFixed(0)+' h';qs('availDown').textContent=q.down.toFixed(0)+' h';qs('availA').textContent=q.a.toFixed(3);qs('availU').textContent=(1-q.a).toFixed(3);let c=qs('availTrackCursor');if(!c){c=document.createElement('div');c.id='availTrackCursor';c.className='time-cursor';qs('availTrack').appendChild(c)}c.style.left=(t/690*100)+'%'} qs('availTime').oninput=renderAvail;
// two pumps
function renderTwo(){const mission=+qs('tpMission').value,deadline=+qs('tpDeadline').value,exp=qs('tpExp').checked;qs('tpMissionLabel').textContent=mission+' h';qs('tpDeadlineLabel').textContent=deadline+' h';function one(prefix){const up=+qs(prefix+'Up').value,rep=+qs(prefix+'Rep').value;qs(prefix+'UpLabel').textContent=up+' h';qs(prefix+'RepLabel').textContent=rep+' h';qs(prefix+'Avail').textContent=(up/(up+rep)).toFixed(3);qs(prefix+'Fails').textContent=(1000/up).toFixed(1);qs(prefix+'Rel').textContent=exp?Math.exp(-mission/up).toFixed(3):'—';qs(prefix+'Maint').textContent=exp?(1-Math.exp(-deadline/rep)).toFixed(3):'—'}one('a');one('b');qs('tpAssumption').innerHTML=exp?'<b>Assumption active:</b> R(t) uses a constant failure rate λ = 1/MTBF and restoration probability uses an exponential down-time model with mean MDT. Availability uses A = MTBF/(MTBF + MDT).':'<b>Model assumption off:</b> MTBF and MDT are enough for A = MTBF/(MTBF + MDT), but they are not enough by themselves to determine the full R(t) or down-time distribution.'}
['tpMission','tpDeadline','tpExp','aUp','aRep','bUp','bRep'].forEach(id=>qs(id).oninput=renderTwo);
// init

const lectureTimes=[25,75,100,150,175,225,275,325,400,500];
const editTimes=lectureTimes.slice();
const editHost=document.getElementById('editSliders');
lectureTimes.forEach((v,i)=>{const lab=document.createElement('label');lab.innerHTML='Pump '+(i+1)+' <input type="range" min="10" max="500" step="5" value="'+v+'" data-edit="'+i+'"> <b>'+v+' hr</b>';editHost.appendChild(lab);lab.querySelector('input').oninput=renderEdit});
document.getElementById('editReset').onclick=()=>{editTimes.splice(0,editTimes.length,...lectureTimes);editHost.querySelectorAll('input').forEach((el,i)=>{el.value=lectureTimes[i];el.nextElementSibling.textContent=lectureTimes[i]+' hr'});renderEdit()};const editPresets={together:[250,250,250,250,250,250,250,250,250,250],decreasing:[10,15,20,25,30,35,500,500,500,500],constant:[10,20,45,50,90,110,165,190,500,500],increasing:[100,180,250,310,360,410,450,475,490,500]};
document.querySelectorAll('[data-preset]').forEach(btn=>btn.onclick=()=>{const times=editPresets[btn.dataset.preset];editTimes.splice(0,editTimes.length,...times);editHost.querySelectorAll('input').forEach((el,i)=>{el.value=times[i]});renderEdit()});

document.getElementById('editTime').oninput=renderEdit;
function editSorted(){return editTimes.slice().sort((a,b)=>a-b)}
function renderEdit(){
  editHost.querySelectorAll('input').forEach(el=>{const i=+el.dataset.edit;editTimes[i]=+el.value;el.nextElementSibling.textContent=el.value+' hr'});
  const tNow=+document.getElementById('editTime').value, dt=25, times=editTimes.slice(), N=times.length;
  document.getElementById('editTimeLabel').textContent=tNow+' h';
  const up=times.filter(x=>x>tNow).length, failed=N-up;
  const next=times.filter(x=>x>tNow&&x<=Math.min(500,tNow+dt)).length;
  const haz=up?next/(up*dt):0;
  document.getElementById('editUp').textContent=up;
  document.getElementById('editR').textContent=(up/N).toFixed(2);
  document.getElementById('editF').textContent=(failed/N).toFixed(2);
  document.getElementById('editH').textContent=tNow>=500?'—':haz.toFixed(4);
  const draw=(id,fn)=>{const svg=document.getElementById(id);fn(svg)};
  draw('editTraj',svg=>{const {el,m,pw,ph,w,h}=svgBase(svg,620,390),xs=x=>m.l+x/500*pw,gap=ph/N;times.forEach((ft,i)=>{const yh=m.t+i*gap+gap*.28,yl=m.t+i*gap+gap*.72;el('text',{x:m.l-6,y:(yh+yl)/2+3,'text-anchor':'end',fill:'#405264','font-size':10},'P'+(i+1));if(tNow<ft){el('line',{x1:xs(0),x2:xs(tNow),y1:yh,y2:yh,stroke:'#2f66b0','stroke-width':3});el('circle',{cx:xs(tNow),cy:yh,r:3,fill:'#e09134'});}else{el('line',{x1:xs(0),x2:xs(ft),y1:yh,y2:yh,stroke:'#2f66b0','stroke-width':3});el('line',{x1:xs(ft),x2:xs(ft),y1:yh,y2:yl,stroke:'#be4748','stroke-width':3});el('line',{x1:xs(ft),x2:xs(Math.min(tNow,500)),y1:yl,y2:yl,stroke:'#be4748','stroke-width':3});el('circle',{cx:xs(Math.min(tNow,500)),cy:yl,r:3,fill:'#be4748'});}});el('line',{x1:xs(tNow),x2:xs(tNow),y1:m.t,y2:h-m.b,stroke:'#e09134','stroke-width':1.4,'stroke-dasharray':'4 3'});[0,250,500].forEach(x=>el('text',{x:xs(x),y:h-8,'text-anchor':'middle',fill:'#667788','font-size':10},x));});
  draw('editRF',svg=>{const {el,m,pw,ph,h}=svgBase(svg,620,390),xs=x=>m.l+x/500*pw,ys=y=>m.t+(1-y)*ph;const step=(pts,color)=>{let d='M '+xs(pts[0][0]).toFixed(1)+' '+ys(pts[0][1]).toFixed(1);for(let i=1;i<pts.length;i++){d+=' L '+xs(pts[i][0]).toFixed(1)+' '+ys(pts[i-1][1]).toFixed(1);d+=' L '+xs(pts[i][0]).toFixed(1)+' '+ys(pts[i][1]).toFixed(1);}el('path',{d,fill:'none',stroke:color,'stroke-width':2.4});};const r=[],f=[];for(let x=0;x<=500;x+=25){const u=times.filter(v=>v>x).length/N;r.push([x,u]);f.push([x,1-u]);}step(r,'#2f66b0');step(f,'#be4748');el('line',{x1:xs(tNow),x2:xs(tNow),y1:m.t,y2:h-m.b,stroke:'#e09134','stroke-width':1.4,'stroke-dasharray':'4 3'});[0,.5,1].forEach(y=>el('text',{x:m.l-6,y:ys(y)+3,'text-anchor':'end',fill:'#667788','font-size':10},String(y)));[0,250,500].forEach(x=>el('text',{x:xs(x),y:h-8,'text-anchor':'middle',fill:'#667788','font-size':10},x));});
  draw('editHaz',svg=>{const {el,m,pw,ph,h}=svgBase(svg,620,390),xs=x=>m.l+x/500*pw;let max=0.02;const bars=[];for(let x=0;x<500;x+=25){const n=times.filter(v=>v>x).length,dn=times.filter(v=>v>x&&v<=x+25).length,hv=n?dn/(n*25):0;bars.push([x+12.5,hv]);if(hv>max)max=hv;}max*=1.25;const ys=y=>m.t+ph-(y/max)*ph;bars.forEach(([x,hv])=>{const X=xs(x),top=ys(hv);el('line',{x1:X,x2:X,y1:h-m.b,y2:top,stroke:'#388856','stroke-width':4});});el('line',{x1:xs(tNow),x2:xs(tNow),y1:m.t,y2:h-m.b,stroke:'#e09134','stroke-width':1.4,'stroke-dasharray':'4 3'});el('text',{x:m.l-6,y:m.t+10,'text-anchor':'end',fill:'#667788','font-size':10},max.toFixed(3));el('text',{x:m.l-6,y:h-m.b,'text-anchor':'end',fill:'#667788','font-size':10},'0');[0,250,500].forEach(x=>el('text',{x:xs(x),y:h-8,'text-anchor':'middle',fill:'#667788','font-size':10},x+' hr'));});
  draw('editHist',svg=>drawObservedHist(svg,times,tNow));
}


const CONT_LAMBDA=0.004, CONT_HORIZON=800;
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const contPool=(()=>{const rnd=mulberry32(1721),out=[];for(let i=0;i<2000;i++){const u=Math.min(1-1e-12,rnd());out.push(-Math.log(1-u)/CONT_LAMBDA)}return out})();
function contFrame(svg,ymax,xLabel,yLabel){const ctx=svgBase(svg,700,430,{l:124,b:76,t:22,r:18});const {el,m,pw,ph,h}=ctx;const xs=x=>m.l+(x/CONT_HORIZON)*pw;const ys=y=>m.t+ph-(Math.max(0,y)/ymax)*ph;const yfmt=v=>ymax>=0.2?v.toFixed(2):v.toFixed(3);for(let i=0;i<=4;i++){const v=ymax*i/4;el('text',{x:m.l-10,y:ys(v)+5,'text-anchor':'end',fill:'#405264','font-size':14},yfmt(v))}[0,200,400,600,800].forEach(x=>el('text',{x:xs(x),y:h-m.b+22,'text-anchor':'middle',fill:'#405264','font-size':14},String(x)));axisTitles(ctx,xLabel,yLabel,16);return {el,xs,ys,m,h}}
function contSteps(el,xs,ys,grid,vals,color){let d='';for(let i=0;i<grid.length-1;i++){const x1=xs(grid[i]),x2=xs(grid[i+1]),y=ys(vals[i]);d+=(i?'L':'M')+x1.toFixed(1)+' '+y.toFixed(1)+' L '+x2.toFixed(1)+' '+y.toFixed(1)+' '}el('path',{d,fill:'none',stroke:color,'stroke-width':2.4})}
function contPop(el,xs,ys,fn){let d='';for(let i=0;i<=160;i++){const x=CONT_HORIZON*i/160;d+=(i?'L':'M')+xs(x).toFixed(1)+' '+ys(fn(x)).toFixed(1)+' '}el('path',{d,fill:'none',stroke:'#8aa0b4','stroke-width':1.3,'stroke-dasharray':'4 3'})}
function renderContinuous(){const N=+qs('contN').value,dt=+qs('contDt').value,times=contPool.slice(0,N),H=CONT_HORIZON;const grid=[];for(let t=0;t<=H+1e-6;t+=dt)grid.push(Math.min(H,t));if(grid[grid.length-1]!==H)grid.push(H);const surv=t=>times.filter(x=>x>t).length;const R=grid.map(t=>surv(t)/N),F=R.map(r=>1-r);const bins=[];for(let t=0;t<H-1e-6;t+=dt){const n=surv(t),dn=times.filter(x=>x>t&&x<=t+dt).length;bins.push({t,w:Math.min(dt,H-t),h:n?dn/(n*dt):0,f:dn/(N*dt)})}const rctx=contFrame(qs('contR'),1,'time (h)','reliability');contPop(rctx.el,rctx.xs,rctx.ys,x=>Math.exp(-CONT_LAMBDA*x));contSteps(rctx.el,rctx.xs,rctx.ys,grid,R,'#2f66b0');const fctx=contFrame(qs('contF'),1,'time (h)','unreliability');contPop(fctx.el,fctx.xs,fctx.ys,x=>1-Math.exp(-CONT_LAMBDA*x));contSteps(fctx.el,fctx.xs,fctx.ys,grid,F,'#be4748');const hVals=bins.map(b=>b.h).filter(v=>v>0).sort((a,b)=>a-b);const hCap=hVals.length?hVals[Math.min(hVals.length-1,Math.floor(hVals.length*0.9))]:0.01;const hmax=Math.max(0.012,Math.min(0.08,hCap*1.25));const hctx=contFrame(qs('contH'),hmax,'time (h)','hazard per hour');bins.forEach(b=>{const y=Math.min(b.h,hmax);hctx.el('rect',{x:hctx.xs(b.t),y:hctx.ys(y),width:Math.max(hctx.xs(b.t+b.w)-hctx.xs(b.t)-1,1),height:hctx.ys(0)-hctx.ys(y),fill:'#388856',opacity:'0.85'})});contPop(hctx.el,hctx.xs,hctx.ys,()=>CONT_LAMBDA);const fVals=bins.map(b=>b.f).sort((a,b)=>a-b);const fCap=fVals.length?fVals[Math.min(fVals.length-1,Math.floor(fVals.length*0.95))]:CONT_LAMBDA;const fmax=Math.max(CONT_LAMBDA*1.4,fCap*1.15);const dctx=contFrame(qs('contDens'),fmax,'time (h)','density per hour');bins.forEach(b=>{const y=Math.min(b.f,fmax);dctx.el('rect',{x:dctx.xs(b.t),y:dctx.ys(y),width:Math.max(dctx.xs(b.t+b.w)-dctx.xs(b.t)-1,1),height:dctx.ys(0)-dctx.ys(y),fill:'#2f66b0',opacity:'0.8'})});contPop(dctx.el,dctx.xs,dctx.ys,x=>CONT_LAMBDA*Math.exp(-CONT_LAMBDA*x))}
['contN','contDt'].forEach(id=>qs(id).onchange=renderContinuous);
function renderLabs(){renderFleet();renderReliability();renderHazard();renderEvolution();renderEdit();renderContinuous()}buildTrack('lifeTrack',true);buildTrack('availTrack',false);renderLabs();renderWeibull();renderLifecycle();renderMaint();renderAvail();renderTwo();
for(const section of document.querySelectorAll('.pump-activity')){
  const plots=section.querySelectorAll('svg.chart');
  if(!plots.length)continue;
  const tip=document.createElement('p');tip.className='chart-scroll-tip';tip.textContent='Swipe a chart sideways to read the full time axis.';
  section.querySelector('.activity-prompt').after(tip);
  for(const plot of plots){
    const window=document.createElement('div');window.className='chart-window';
    const width=plot.viewBox.baseVal.width;
    window.style.setProperty('--plot-width',Math.ceil(width*.95)+'px');
    plot.before(window);window.append(plot);
  }
}

(() => {
  const activities = [...document.querySelectorAll('.pump-activity')];
  const lab = document.getElementById('pump-labs');
  const dialog = document.getElementById('relatedSlidePreview');
  const title = document.getElementById('slidePreviewTitle');
  const zoom = document.getElementById('zoomSlidePreview');
  const figure = dialog.querySelector('figure');
  const image = figure.querySelector('img');
  let previewTrigger;
  let current;

  function showActivity() {
    const route = location.hash.slice(1);
    const requested = route === 'lab-data' ? 'lab-reliability' : route;
    const target = activities.find(activity => activity.id === requested) ?? activities[0];
    for (const activity of activities) {
      activity.hidden = activity !== target;
      if (activity.hidden) {
        // Pause an animation if its activity is left through a deep link.
        const pause = [...activity.querySelectorAll('button')].find(button => button.textContent === 'Pause');
        pause?.click();
      }
    }
    const heading = target.querySelector('h1');
    document.title = heading.textContent + ' · MIE1721H';
    if (current) {
      heading.focus({preventScroll: true});
      window.scrollTo(0, 0);
    }
    if (route === 'lab-data') {
      const background = target.querySelector('details');
      background.open = true;
      background.querySelector('summary').focus();
    }
    current = target;
  }

  function setZoom(enlarged) {
    dialog.classList.toggle('zoomed', enlarged);
    zoom.textContent = enlarged ? 'Zoom out' : 'Zoom in';
    zoom.setAttribute('aria-pressed', String(enlarged));
    if (!enlarged) figure.scrollTo(0, 0);
  }

  lab.addEventListener('click', event => {
    const trigger = event.target.closest('button[data-preview-page]');
    if (!trigger) return;
    previewTrigger = trigger;
    const page = trigger.dataset.previewPage;
    title.textContent = 'Week 2 · Slide ' + page;
    image.alt = 'Slide ' + page + ' from Reliability from life data';
    image.src = 'media/week-02-slide-' + page + '.webp';
    setZoom(false);
    dialog.showModal();
  });
  zoom.addEventListener('click', () => setZoom(!dialog.classList.contains('zoomed')));
  dialog.addEventListener('close', () => previewTrigger?.focus());
  window.addEventListener('hashchange', showActivity);
  showActivity();
})();

/* The same five illustrative pad histories appear in the introduction and probability lesson. */
globalThis.MIEQualitySamples = (() => {
  const hours = [0, 4, 6, 8, 9];
  const series = [
    {name:'A', values:[179,179.5,180.25,181,181.5], color:'#007466'},
    {name:'B', values:[179,180,181.5,183,184], color:'#6a5299'},
    {name:'C', values:[179,181,183,185,187], color:'#20509e'},
    {name:'D', values:[179,182,184.5,187,189], color:'#965b0c'},
    {name:'E', values:[179,183,186,189,191], color:'#973f50'}
  ];
  const speedReadings = [94,97,100,103,106];
  // At each age, distance = 179 + offset + scale * W for the same pad-specific Gamma(3,1) draw W.
  const wearModels = [
    {age:0,offset:0,scale:0}, {age:2,offset:0,scale:.7}, {age:4,offset:.35,scale:.95},
    {age:6,offset:.85,scale:1.2}, {age:8,offset:1.2,scale:1.65}
  ];
  function element(tag, text) {
    const e = document.createElement(tag);
    if(text !== undefined) e.textContent = text;
    return e;
  }
  function diagram(width, height, description) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox', '0 0 '+width+' '+height);
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label',description);
    function add(kind, attributes, content) {
      const shape=document.createElementNS(ns,kind);
      for(const [name,value] of Object.entries(attributes)) shape.setAttribute(name,value);
      if(content !== undefined) shape.textContent=content;
      svg.append(shape);
      return shape;
    }
    const text=(x,y,content,anchor='middle',color='#294253')=>add('text',
      {x,y,'text-anchor':anchor,'font-family':'Segoe UI, Arial, sans-serif','font-size':13,fill:color},content);
    const line=(x1,y1,x2,y2,stroke,width=1,dash='')=>add('line',{x1,y1,x2,y2,stroke,'stroke-width':width,'stroke-dasharray':dash});
    return {svg,add,text,line};
  }
  // Smooth, increasing curves through the coordinates used in the lecture.
  function wearPath(values,x,y,lastAge=9) {
    const slopes=hours.slice(1).map((t,i)=>(values[i+1]-values[i])/(t-hours[i]));
    const tangent=hours.map((_,i)=>{
      if(i===0)return slopes[0];
      if(i===slopes.length)return slopes[i-1];
      return 2/(1/slopes[i-1]+1/slopes[i]);
    });
    let d='M '+x(hours[0])+' '+y(values[0]);
    for(let i=0;i<slopes.length && hours[i+1]<=lastAge;i++){
      const dt=(hours[i+1]-hours[i])/3;
      d+=' C '+x(hours[i]+dt)+' '+y(values[i]+dt*tangent[i])+' '+
        x(hours[i+1]-dt)+' '+y(values[i+1]-dt*tangent[i+1])+' '+x(hours[i+1])+' '+y(values[i+1]);
    }
    return d;
  }
  function standardPath(x,y,lastAge){return wearPath(series[2].values,x,y,lastAge)}
  function wearDiagram(all, age) {
    const g=diagram(430,267,'Stopping distance versus operating age on the accelerated duty cycle. '+(all?'Five smooth paths share a starting value and then diverge.':'Pad C reaches 185 feet at eight hours.'));
    const x=t=>43+t*37.2,y=v=>211-(v-179)*13.7;
    g.text(8,18,'Stopping distance from 60 mph (ft)','start');
    g.add('rect',{x:43,y:y(185),width:x(9)-43,height:y(179)-y(185),fill:'#eaf3f7'});
    for(const d of [179,181,183,185,187,189,191]){
      g.line(43,y(d),x(9),y(d),d===185?'#a43e28':'#d4e0e8',d===185?1.8:1,d===185?'5 3':'');
      g.text(38,y(d)+4,d,'end');
    }
    if(age)g.line(x(age),y(191),x(age),y(179)+7,'#19334b',1.5,'3 3');
    (all?series:[series[2]]).forEach(pad=>{
      g.add('path',{d:wearPath(pad.values,x,y),fill:'none',stroke:pad.color,'stroke-width':2.2});
      g.text(x(9)+9,y(pad.values.at(-1))+4,pad.name,'start',pad.color);
    });
    g.line(43,y(191),43,219,'#637988');g.line(43,219,x(9)+2,219,'#637988');
    [0,2,4,6,8,9].forEach(t=>{g.line(x(t),219,x(t),223,'#637988');g.text(x(t),239,t)});
    g.text(209,260,'Operating age of the pad (h)');
    return g.svg;
  }
  function cutDiagram(age) {
    const i=hours.indexOf(age), values=series.map(p=>p.values[i]);
    const g=diagram(251,267,'Five stopping distances at '+age+' hours, '+values.join(', ')+' ft for pads A to E.');
    const y=v=>211-(v-179)*13.7;
    g.text(12,18,'Five pad distances at '+age+' h (ft)','start');
    g.add('rect',{x:68,y:y(185),width:152,height:y(179)-y(185),fill:'#eaf3f7'});
    g.line(78,y(191),78,y(179),'#8aa0af');
    g.line(68,y(185),87,y(185),'#a43e28',1.8,'5 3');
    g.line(142,y(185),220,y(185),'#a43e28',1.8,'5 3');
    for(const pad of series) {
      const value=pad.values[i],row=y(value);
      g.text(61,row+4,value,'end');
      g.add('circle',{cx:78,cy:row,r:4.3,fill:pad.color,stroke:'white','stroke-width':1});
      g.text(94,row+4,'Pad '+pad.name,'start',pad.color);
    }
    g.text(216,y(185)-6,'Limit','end','#963e26');
    return g.svg;
  }
  function densityDiagram() {
    const g=diagram(590,280,'Illustrative stopping-distance densities at 2, 4, 6 and 8 operating hours. The shaded area below 185 ft declines as the pads age.');
    const y=v=>220-(v-179)*8.65;
    g.text(8,18,'Stopping distance from 60 mph (ft)','start');
    g.line(47,y(200),47,220,'#718493');
    [179,182,185,188,191,194,197,200].forEach(value=>{
      g.text(40,y(value)+4,value,'end');g.line(45,y(value),565,y(value),'#d8e2eb');
    });
    // The same illustrative shifted gamma family used in the lecture. All densities
    // share a horizontal scale, so shaded areas may be compared across ages.
    const bases=[62,203,345,473];
    for(const [i,{age,offset,scale}] of wearModels.slice(1).entries()){
      const base=bases[i];
      function outline(stop) {
        const lower=179+offset;
        const points=[[base,y(lower)]];
        for(let i=0;i<=160;i++){
          const d=(stop-lower)*i/160;
          const density=d*d*Math.exp(-d/scale)/(2*scale**3);
          points.push([base+240*density,y(lower+d)]);
        }
        points.push([base,y(stop)]);
        return points.map(p=>p.join(',')).join(' ');
      }
      g.add('polygon',{points:outline(200),fill:'#f3f6f8',stroke:'#446b92','stroke-width':1.5});
      g.add('polygon',{points:outline(185),fill:'#77b9ac',stroke:'none'});
      g.line(base,y(179),base,y(200),'#627d91',1);
      g.text(base+20,242,age+' h');
    }
    g.line(47,y(185),565,y(185),'#a43e28',1.7,'5 3');
    g.text(562,y(185)-5,'185 ft','end','#963e26');
    g.text(293,267,'Shaded area = probability of a stop within the limit');
    return g.svg;
  }
  function reliabilityAt(age) {
    if(age===0)return 1;
    const upper=wearModels.findIndex(model=>model.age>=age);
    const left=wearModels[upper-1],right=wearModels[upper];
    const f=(age-left.age)/(right.age-left.age);
    const offset=left.offset+f*(right.offset-left.offset);
    const scale=left.scale+f*(right.scale-left.scale);
    const z=(185-179-offset)/scale;
    return 1-Math.exp(-z)*(1+z+z*z/2);
  }
  function reliabilityDiagram() {
    const g=diagram(520,245,'One model reliability line from 1 at release to 0.80 at 6 hours and 0.56 at 8 hours.');
    const x=t=>52+t*52,y=r=>192-142*r;
    g.text(9,21,'Reliability R(t)','start');
    for(const r of [0,.25,.5,.75,1]){
      g.line(x(0),y(r),x(8),y(r),'#d8e2eb');g.text(43,y(r)+4,r.toFixed(2),'end');
    }
    g.line(x(0),y(1),x(0),y(0),'#627d91');g.line(x(0),y(0),x(8),y(0),'#627d91');
    for(const {age} of wearModels){
      g.line(x(age),y(0),x(age),y(0)+4,'#627d91');g.text(x(age),y(0)+20,age);
    }
    const points=Array.from({length:161},(_,i)=>x(i/20)+','+y(reliabilityAt(i/20))).join(' ');
    g.add('polyline',{points,fill:'none',stroke:'#20509e','stroke-width':3});
    g.text(260,237,'Operating age of the original pad (h)');
    return g.svg;
  }
  function speedDiagram(multiple) {
    const g=diagram(428,118,'Speedometer readings at a true speed of 100 km/h. The inclusive acceptance interval is from 95 to 105 km/h.');
    const x=v=>24+(v-93)*27;
    g.text(12,19,'Indicated speed (km/h)','start');
    g.add('rect',{x:x(95),y:32,width:x(105)-x(95),height:46,fill:'#eaf3f7'});
    g.line(x(93),79,x(107),79,'#637988');
    for(const v of [95,105]){
      g.line(x(v),31,x(v),83,'#20509e',1.6,'4 3');
      g.text(x(v),101,v);
    }
    for(const v of (multiple?speedReadings:[103])){
      g.add('circle',{cx:x(v),cy:63,r:4,fill:'#253c54'});
      g.text(x(v),52,v);
    }
    return g.svg;
  }
  function countQuestion(host,noun,values,passes,explanation) {
    const field=element('label','How many of the five '+noun+' pass? ');
    const select=element('select'),button=element('button','Check count');
    select.add(new Option('Choose a count',''));
    for(let n=0;n<=values.length;n++)select.add(new Option(String(n),String(n)));
    field.append(select);button.type='button';button.disabled=true;
    const answer=element('p');answer.setAttribute('aria-live','polite');answer.className='sample-answer';
    select.onchange=()=>{button.disabled=select.value==='';answer.textContent=''};
    button.onclick=()=>{
      const count=values.filter(passes).length;
      answer.textContent=Number(select.value)===count?explanation:'Check the limits again. A point exactly on a limit counts as a pass.';
    };
    host.append(field,button,answer);
  }
  function toggle(caption,fn) {
    const button=element('button',caption);button.type='button';button.onclick=fn;return button;
  }
  function mountPads(host, first='all') {
    let all=first!=='one',age=first==='slice'?8:0,model='';
    const plot=element('div'), controls=element('div'), task=element('div'), caption=element('p');
    plot.className='sample-plots';controls.className='sample-controls';caption.className='sample-caption';
    host.classList.add('measurement-sample');host.replaceChildren(controls,plot,caption,task);
    function draw(){
      plot.replaceChildren(model==='reliability'?reliabilityDiagram():model==='densities'?densityDiagram():wearDiagram(all,age));
      plot.classList.toggle('sample-pair',Boolean(age)&&!model);
      if(age&&!model)plot.append(cutDiagram(age));
      caption.textContent=model==='reliability'?
        'Each height on the line is the shaded probability from the wear model at that age. The model gives R(6) ≈ 0.80 and R(8) ≈ 0.56. The five example pads gave fractions of 4/5 and 3/5.':model==='densities'?
        'Each sideways curve represents a possible population distribution at one operating age. Compare the shaded areas below the same limit. These shapes are illustrative.':
        all?'Each curve follows one unreplaced standard pad on the same accelerated duty cycle. All five begin at 179 ft. The shaded band meets the requirement.':
        'Pad C is the design reference. Its stopping distance reaches the 185 ft limit at 8 operating hours.';
      controls.replaceChildren();task.replaceChildren();
      if(!all)controls.append(toggle('Show all five pad histories',()=>{all=true;draw()}));
      else {
        for(const t of [6,8]){
          const b=toggle('Take the '+t+' h slice',()=>{age=t;model='';draw()});
          b.setAttribute('aria-pressed',String(age===t&&!model));controls.append(b);
        }
        for(const [key,label] of [['densities','Compare population distributions'],['reliability','Plot reliability over time']]){
          const b=toggle(label,()=>{model=key;draw()});
          b.setAttribute('aria-pressed',String(model===key));controls.append(b);
        }
        controls.append(toggle('Show only the reference pad',()=>{all=false;age=0;model='';draw()}));
      }
      if(model){
        task.append(element('p','Reliability R(t) is the probability that a pad entering service within specification keeps meeting the braking requirement throughout the first t operating hours under the specified duty. Here stopping distance only increases and the pads remain in service without repair, so passing at t means the pad has passed throughout.'));
        task.append(element('p','What else would you need to know if the stopping distance could improve again after crossing the limit? What if the car also had a steering requirement?'));
      } else if(age){
        const values=series.map(p=>p.values[hours.indexOf(age)]);
        const answer=age===6?'A, B, C and D pass. The observed fraction is 4/5 = 80%.':'A, B and C pass. C lies exactly on the limit. The observed fraction is 3/5 = 60%.';
        countQuestion(task,'pads',values,v=>v<=185,answer+' This fraction estimates the chance for another comparable pad. Each passing pad has stayed within the limit from entry to '+age+' h.');
      }
    }
    draw();
  }
  function mountSpeed(host) {
    let all=false;
    const plot=element('div'),controls=element('div'),task=element('div');
    host.classList.add('measurement-sample');plot.className='sample-speed';controls.className='sample-controls';
    host.replaceChildren(controls,plot,task);
    function draw(){
      plot.replaceChildren(speedDiagram(all));controls.replaceChildren();task.replaceChildren();
      if(!all)task.append(element('p','One new car reads 103 km/h at a true 100 km/h. It passes the inclusive interval of 95–105 km/h.'));
      else countQuestion(task,'cars',speedReadings,v=>v>=95 && v<=105,'The readings 97, 100 and 103 km/h pass. The observed fraction is 3/5 = 60% for this sample of new cars.');
      controls.append(toggle(all?'Show one car':'Show all five cars',()=>{all=!all;draw()}));
    }
    draw();
  }
  return {mountPads,mountSpeed,standardPath};
})();

/* Embedded Week 1 exercise. Each mount keeps its own counts and response state. */
(() => {
  'use strict';

  let instance = 0;
  const groups = [
    {id: 'produced', name: 'Cars produced', initial: 100},
    {id: 'accepted', name: 'Cars accepted at release', initial: 90},
    {id: 'survived', name: 'Cars completing the mission', initial: 72},
  ];
  const questions = [
    {title: 'Initial yield', text: 'What fraction passed the release test?',
      numerator: 'accepted', denominator: 'produced',
      correction: 'Include every car submitted for release, including the cars that failed the test.'},
    {title: 'Mission reliability among accepted cars', text: 'Of the cars that entered service, what fraction finished the mission?',
      numerator: 'survived', denominator: 'accepted',
      correction: 'Start the clock after the release test. Every car accepted at release entered this mission, including cars that later failed.'},
    {title: 'Pass and survive', text: 'What fraction both passed release and finished the mission?',
      numerator: 'survived', denominator: 'produced',
      correction: 'Follow the entire production group from the original release test. A rejected car could never achieve both outcomes.'},
  ];
  const formatPercent = new Intl.NumberFormat('en-CA', {style: 'percent', maximumFractionDigits: 2});
  const css = `
    .mie-cohort {color:#24384a;font:inherit;max-width:54rem;min-width:0}
    .mie-cohort * {box-sizing:border-box}
    .mie-cohort fieldset {padding:0;border:0;min-width:0;margin:0 0 1rem}
    .mie-cohort legend {font-weight:700;padding:0 0 .45rem;color:#183b61}
    .mie-cohort .mc-counts {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr));gap:.7rem}
    .mie-cohort label {display:grid;align-content:start;gap:.3rem;font-size:1rem}
    .mie-cohort input,.mie-cohort select {font:inherit;box-sizing:border-box;width:100%;min-width:0;max-width:100%;background:white;color:#19344d;border:1px solid #8296a7;border-radius:4px;min-height:2.55rem;padding:.35rem .55rem}
    .mie-cohort input[aria-invalid="true"],.mie-cohort select[aria-invalid="true"] {border-color:#9a391c;border-width:2px}
    .mie-cohort .mc-question {display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:.2rem 1rem;align-items:start;padding:.7rem 0;border-top:1px solid #d9e3ec}
    .mie-cohort .mc-question strong {display:block;color:#163e67}
    .mie-cohort .mc-feedback {grid-column:1/-1;color:#873a24;margin:.2rem 0 0}
    .mie-cohort .mc-answer {grid-column:1/-1;font-weight:650;color:#075d55}
    .mie-cohort .mc-status {color:#354d61;margin:.65rem 0;min-height:1.4rem}
    .mie-cohort .mc-invalid {color:#873a24}
    .mie-cohort button {font:inherit;font-weight:650;min-height:2.55rem;color:white;background:#2050a0;border:1px solid #2050a0;border-radius:4px;padding:.35rem .85rem;cursor:pointer}
    .mie-cohort button:disabled {color:#41566d;background:#e3eaf0;border-color:#a4b3c1;cursor:default;opacity:1}
    .mie-cohort :focus-visible {outline:3px solid #00756d;outline-offset:2px}
    .mie-cohort [hidden] {display:none!important}
    @media(max-width:620px){.mie-cohort .mc-question{grid-template-columns:minmax(0,1fr);gap:.45rem}.mie-cohort select{width:100%}}
  `;

  function mount(root) {
    if (!root) return;
    const key = 'mc-cohort-' + (++instance);
    const article = document.createElement('div');
    article.className = 'mie-cohort';
    article.dataset.cohortExercise = 'true';
    const options = '<option value="">Choose a group</option>' +
      groups.map(g => '<option value="' + g.id + '">' + g.name + '</option>').join('');
    const inputs = groups.map(g => '<label>' + g.name +
      '<input type="number" inputmode="numeric" min="0" step="1" value="' + g.initial +
      '" data-count="' + g.id + '" aria-describedby="' + key + '-status"></label>').join('');
    const items = questions.map((q, i) => {
      const id = key + '-q' + i;
      return '<div class="mc-question"><div id="' + id + '"><strong>' + q.title + '</strong>' + q.text +
        '</div><label>Denominator<select data-choice="' + i + '" aria-label="Denominator for ' + q.title +
        '" aria-describedby="' + id + ' ' + id + '-hint">' + options +
        '</select></label><p class="mc-feedback" id="' + id + '-hint" hidden></p>' +
        '<div class="mc-answer" data-answer="' + i + '" hidden></div></div>';
    }).join('');
    article.innerHTML = '<style>' + css + '</style><p>Follow one production run through release and one mission. ' +
      'Every accepted car starts the mission and its outcome is known.</p>' +
      '<fieldset><legend>Production and mission records</legend><div class="mc-counts">' + inputs +
      '</div></fieldset><fieldset><legend>Which group is the denominator?</legend>' + items +
      '</fieldset><button type="button">Check denominators and reveal</button>' +
      '<p class="mc-status" role="status" aria-live="polite" id="' + key + '-status"></p>';
    root.replaceChildren(article);

    const fields = Array.from(article.querySelectorAll('[data-count]'));
    const choices = Array.from(article.querySelectorAll('[data-choice]'));
    const answers = Array.from(article.querySelectorAll('[data-answer]'));
    const hints = Array.from(article.querySelectorAll('.mc-feedback'));
    const button = article.querySelector('button');
    const status = article.querySelector('.mc-status');
    let revealed = false;

    function feedback(message, invalid) {
      status.textContent = message;
      status.classList.toggle('mc-invalid', invalid);
    }

    function validateCounts() {
      let error = '';
      const counts = {};
      fields.forEach(input => {
        input.removeAttribute('aria-invalid');
        const n = input.valueAsNumber;
        if (!Number.isSafeInteger(n) || n < 0 || input.value.trim() === '') {
          input.setAttribute('aria-invalid', 'true');
          error = 'Enter a nonnegative whole number for each count.';
        }
        counts[input.dataset.count] = n;
      });
      if (!error && counts.accepted > counts.produced) {
        fields[1].setAttribute('aria-invalid', 'true');
        error = 'The accepted count cannot exceed the number produced.';
      }
      if (!error && counts.survived > counts.accepted) {
        fields[2].setAttribute('aria-invalid', 'true');
        error = 'The completion count cannot exceed the number accepted at release.';
      }
      button.disabled = Boolean(error);
      return {counts, error};
    }

    function clearAnswers() {
      answers.forEach(a => { a.hidden = true; a.textContent = ''; });
    }

    function clearCorrections() {
      hints.forEach(h => { h.hidden = true; h.textContent = ''; });
      choices.forEach(s => s.removeAttribute('aria-invalid'));
    }

    function showAnswers(counts) {
      questions.forEach((q, i) => {
        const numerator = counts[q.numerator], denominator = counts[q.denominator];
        const emptyGroup = q.denominator === 'produced' ? 'no cars were produced' : 'no cars entered service';
        answers[i].textContent = numerator + ' / ' + denominator + (denominator === 0 ?
          ' — undefined because ' + emptyGroup + '.' :
          ' = ' + formatPercent.format(numerator / denominator));
        answers[i].hidden = false;
      });
    }

    function countsChanged() {
      clearCorrections();
      const {counts, error} = validateCounts();
      if (error) {
        revealed = false;
        clearAnswers();
        feedback(error, true);
      } else if (revealed) {
        showAnswers(counts);
        feedback('The fractions now use the revised counts.', false);
      } else {
        clearAnswers();
        feedback('', false);
      }
    }

    fields.forEach(input => input.addEventListener('input', countsChanged));
    choices.forEach(select => select.addEventListener('change', () => {
      revealed = false;
      clearCorrections();
      clearAnswers();
      const {error} = validateCounts();
      feedback(error, Boolean(error));
    }));
    button.addEventListener('click', () => {
      clearCorrections();
      const {counts, error} = validateCounts();
      if (error) { feedback(error, true); return; }
      let firstError = null;
      choices.forEach((select, i) => {
        if (select.value === questions[i].denominator) return;
        select.setAttribute('aria-invalid', 'true');
        hints[i].textContent = select.value ? questions[i].correction : 'Choose a group for this question.';
        hints[i].hidden = false;
        if (!firstError) firstError = select;
      });
      revealed = !firstError;
      if (firstError) {
        clearAnswers();
        feedback('Check the marked denominator choices, then try again.', true);
        firstError.focus();
      } else {
        showAnswers(counts);
        feedback('All three denominators are correct. Change the counts to test another cohort.', false);
      }
    });
  }

  globalThis.MIEWeekOneCohort = {mount};
})();

(()=>{
  const $ = id => document.getElementById(id);
  const C = {blue:'#2050A0',navy:'#304050',pale:'#EAF3FA',line:'#A9BED6',red:'#BE4748',green:'#388856',orange:'#E09134',muted:'#667788'};
  const fmt = (x,d=1) => Number(x).toLocaleString('en-CA',{minimumFractionDigits:d,maximumFractionDigits:d});
  const val = id => Number($(id).value);
  const clamp = x => Math.max(0,Math.min(1,x));
  const metric = (value,label) => '<div class="metric"><strong>'+value+'</strong><span>'+label+'</span></div>';
  const out = (id,value) => $(id+'Out').value=value;
  function svg(body,label,h=320) {
    return '<svg role="img" aria-label="'+label+'" viewBox="0 0 1000 '+h+'" xmlns="http://www.w3.org/2000/svg"><style>text{font-family:Segoe UI,Arial,sans-serif;fill:'+C.navy+';font-size:17px}.small{font-size:14px}</style>'+body+'</svg>';
  }
  function line(x1,y1,x2,y2,color=C.line,width=1,dash='') {
    return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" stroke-width="'+width+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
  }
  function text(x,y,s,anchor='middle',color=C.navy,cls='') {
    return '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" style="fill:'+color+'"'+(cls?' class="'+cls+'"':'')+'>'+s+'</text>';
  }
  function circle(x,y,c=C.blue,r=6) {
    return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
  }
  function path(points,color=C.blue,width=3) {
    return '<path d="'+points.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+','+p[1].toFixed(2)).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'"/>';
  }
  const carTests=[
    {name:'Urban fuel economy',target:'40 mpg',limit:'≥ 38 mpg',a:39,b:41,min:38},
    {name:'Maximum speed',target:'100 mph',limit:'≥ 98 mph',a:101,b:101,min:98},
    {name:'Time from 0 to 60 mph',target:'13 s',limit:'≤ 14 s',a:13.5,b:13.5,max:14},
    {name:'Stopping distance from 60 mph',target:'180 ft',limit:'≤ 185 ft',a:184,b:187,max:185},
    {name:'Engine noise',target:'70 dB',limit:'≤ 72 dB',a:69,b:69,max:72},
    {name:'Exhaust CO',target:'1%',limit:'≤ 1.1%',a:0.9,b:0.9,max:1.1},
    {name:'Ride comfort',target:'—',limit:'≥ 3 out of 5',a:4,b:4,min:3,options:['1','2','3','4','5']},
    {name:'Starts first time',target:'—',limit:'Yes',a:1,b:1,min:1,options:['No','Yes']}
  ];
  function renderCar(){
    let passed=0, missing=0;
    carTests.forEach((test,i)=>{
      const input=$('carInput'+i), result=$('carCheck'+i), value=Number(input.value);
      const valid=input.value!=='' && Number.isFinite(value) && value>=0 && input.validity.valid;
      const pass=valid && value>=(test.min??0) && value<=(test.max??Infinity);
      result.textContent=valid?(pass?'Pass':'Fail'):'Enter a value';
      result.className=valid?(pass?'good':'bad'):'warn';
      if(pass)passed++; if(!valid)missing++;
    });
    $('carResult').textContent=missing?'Incomplete record. Enter all eight observations.':passed===8?'Accept. All eight requirements pass.':'Hold. '+passed+' of eight requirements pass.';
    return {passed,missing};
  }
  function loadCar(which){
    carTests.forEach((test,i)=>$('carInput'+i).value=test[which]);
    renderCar();
  }
  carTests.forEach((test,i)=>{
    const row=$('carRows').insertRow();
    const head=document.createElement('th');head.scope='row';head.textContent=test.name;row.append(head);
    row.insertCell().textContent=test.target;row.insertCell().textContent=test.limit;
    const input=document.createElement(test.options?'select':'input');
    if(test.options)test.options.forEach((s,k)=>input.add(new Option(s,i===6?k+1:k)));
    else {input.type='number';input.step='any';input.min='0';}
    input.id='carInput'+i;input.setAttribute('aria-label',test.name);input.value=test.a;
    row.insertCell().append(input);row.insertCell().id='carCheck'+i;input.oninput=renderCar;
  });
  $('carA').onclick=()=>loadCar('a');$('carB').onclick=()=>loadCar('b');
  function renderQuality() {
    const shift=val('qShift'),spread=val('qSpread');
    const values=[94,96,98,99,100,100,101,102,104,106].map(x=>100+shift+spread*(x-100));
    const n=values.filter(x=>x>=95-1e-9&&x<=105+1e-9).length;
    out('qShift',fmt(shift,2)+' km/h');out('qSpread',fmt(spread,2)+'×');
    const Y=x=>250-(x-80)/40*210;
    let b='<rect x="85" y="'+Y(105)+'" width="870" height="'+(Y(95)-Y(105))+'" fill="'+C.pale+'"/>';
    [80,90,95,100,105,110,120].forEach(t=>{b+=line(85,Y(t),955,Y(t),t===95||t===105?C.muted:'#e6edf3',1,t===95||t===105?'6 4':'');b+=text(72,Y(t)+5,String(t),'end');});
    values.forEach((v,i)=>{const x=120+i*89;b+=circle(x,Y(v),v>=95-1e-9&&v<=105+1e-9?C.blue:C.red,7);b+=text(x,277,'C'+(i+1));b+=text(x,Y(v)-14,fmt(v,1),'middle',C.muted,'small');});
    b+=text(24,22,'Indicated speed (km/h)','start')+text(515,310,'Car in acceptance sample');
    $('qualityChart').innerHTML=svg(b,'Ten car speedometer readings against the 95 to 105 km/h requirement');
    $('qualityMetrics').innerHTML=metric(n+' / 10','Meet the speedometer requirement')+metric(10-n+' / 10','Outside the requirement')+metric(fmt(n*10,0)+'%','Observed sample conformance');
    return {values,pass:n};
  }
  function renderAvailability() {
    const failure=val('aFailure'),repair=val('aRepair'),end=failure+repair;
    const down=Math.min(repair,100-failure),up=100-down;
    out('aFailure',failure+' h');out('aRepair',repair+' h');
    const X=t=>100+t*8.4;
    let b=line(100,210,940,210);
    [0,20,40,60,80,100].forEach(t=>{b+=line(X(t),205,X(t),215)+text(X(t),242,t);});
    b+=text(80,82,'Up','end')+text(80,172,'Down','end');
    b+=line(100,75,X(failure),75,C.blue,5)+line(X(failure),75,X(failure),165,C.red,3);
    if(down>0)b+=line(X(failure),165,X(Math.min(end,100)),165,C.red,5);
    if(end<100)b+=line(X(end),165,X(end),75,C.blue,3)+line(X(end),75,940,75,C.blue,5);
    b+=text(520,288,'Observation time (h)')+text(X(failure),38,'First failure','middle',C.red);
    $('availabilityChart').innerHTML=svg(b,'One pump uptime and downtime during a 100 hour observation',300);
    $('availabilityMetrics').innerHTML=metric(up+' h','Up time')+metric(down+' h','Down time')+metric(up+'%','Observed time availability')+metric('1','Recorded first failure');
    return {up,down,availability:up/100,firstFailure:failure};
  }
  function renderInspection() {
    const interval=val('iInterval'),response=val('iResponse'),next=Math.ceil(110/interval)*interval;
    const detected=next<170,completion=next+response,success=detected&&completion<170;
    out('iInterval',interval+' h');out('iResponse',response+' h');
    const X=t=>90+t*3.5;
    let b='<rect x="'+X(110)+'" y="40" width="'+(X(170)-X(110))+'" height="170" fill="'+C.pale+'"/>';
    b+=line(90,160,930,160,C.line,2);
    for(let t=0;t<=240;t+=interval)b+=circle(X(t),160,C.blue,6);
    b+=line(X(110),45,X(110),210,C.orange,2,'6 4')+line(X(170),45,X(170),210,C.red,2,'6 4');
    b+=text(X(110),25,'Detectable','middle',C.orange)+text(X(170),25,'Untreated failure','middle',C.red);
    if(detected){b+=circle(X(next),160,C.green,9);b+=line(X(next),95,X(Math.min(completion,240)),95,success?C.green:C.red,5);b+=text(X(next),75,'Detect','middle',C.green);b+=text(X(Math.min(completion,240)),125,'Action finishes','middle',success?C.green:C.red);}
    [0,60,110,170,240].forEach(t=>b+=text(X(t),240,t));
    b+=text(520,290,'Operating time (h)');
    $('inspectionChart').innerHTML=svg(b,'Inspection visits compared with the detectable fault and untreated failure times',310);
    $('inspectionMetrics').innerHTML=metric(next+' h','First visit at or after detectability')+metric(detected?completion+' h':'No early detection','Action completion time')+metric(success?(170-completion)+' h':'0 h','Positive time margin before failure');
    $('inspectionStatus').textContent=success?'The action finishes before untreated failure.':detected?'The fault is detected, but the response finishes too late.':'No inspection detects this fault before untreated failure.';
    $('inspectionStatus').style.color=success?C.green:C.red;
    renderJoint();
    return {interval,response,next,detected,completion,success,margin:success?170-completion:0};
  }
  // Normal CDF approximation (maximum absolute error below 8e-8).
  function normalCDF(z) {
    const x=Math.abs(z), t=1/(1+0.2316419*x);
    const polynomial=t*(0.319381530+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
    const tail=Math.exp(-x*x/2)*polynomial/Math.sqrt(2*Math.PI);
    return z<0 ? tail : 1-tail;
  }

  function renderProcess() {
    const mean=val('pMean'), sigma=val('pSigma'), shift=val('pGroup');
    out('pMean',fmt(mean,2)); out('pSigma',fmt(sigma,2)); out('pGroup',fmt(shift,2));
    const cp=10/(6*sigma), cpk=Math.min(105-mean,mean-95)/(3*sigma);
    const yieldRate=normalCDF((105-mean)/sigma)-normalCDF((95-mean)/sigma);
    const X=q=>90+(q-80)*21, Y=q=>205-145*Math.exp(-0.5*((q-mean)/sigma)**2);
    const curve=Array.from({length:401},(_,i)=>[X(80+i/10),Y(80+i/10)]);
    const shade=curve.filter(([x])=>x>=X(95)&&x<=X(105));
    let b='<polygon points="'+[[X(95),205],...shade,[X(105),205]].map(p=>p.join(',')).join(' ')+'" fill="'+C.pale+'"/>';
    b+=path(curve)+line(90,205,930,205);
    for(const q of [80,90,95,100,105,110,120]) {
      b+=text(X(q),230,q);
      if(q===95||q===105)b+=line(X(q),38,X(q),205,C.muted,1.5,'5 4');
    }
    b+=text(510,265,'Indicated speed at true 100 km/h (km/h)')+text(90,24,'Normal density, scaled to its peak','start');
    $('processChart').innerHTML=svg(b,'Normal indicated-speed curve; shaded area represents the fraction that meets specification',280);
    $('processMetrics').innerHTML=metric(fmt(cp,2),'Potential capability Cp')+metric(fmt(cpk,2),'Capability at this mean Cpk')+metric(fmt(100*yieldRate,2)+'%','Modelled speedometer yield');
    const readings=[99,99,100,101,101].map(q=>q+shift), groupMean=100+shift;
    const signalled=Math.abs(shift)>0.577*3.5;
    const passing=readings.filter(q=>q>=95&&q<=105).length;
    $('pReadings').textContent='Five readings (km/h): '+readings.map(q=>fmt(q,2)).join(', ')+'.';
    $('groupMetrics').innerHTML=metric(fmt(groupMean,2),signalled?'Mean · outside control limits':'Mean · within control limits')+metric('2.00','Range · within control limits')+metric(passing+' / 5','Individual readings within specification');
    return {cp,cpk,yieldRate,groupMean,signalled,passing};
  }

  function renderProbability() {
    const flow=val('bFlow')/100, start=val('bStart')/100, trial=val('bTrial')/100;
    out('bFlow',fmt(flow*100,0)+'%'); out('bStart',fmt(start*100,0)+'%'); out('bTrial',fmt(trial*100,0)+'%');
    const both=flow*start;
    $('probMetrics').innerHTML=metric(fmt(100*both,2)+'%','Pass both tests')+metric(fmt(100*(1-both),2)+'%','Miss at least one requirement')+metric(fmt(1000*both,1),'Expected releases per 1,000');
    const weights=[1,5,10,10,5,1], probs=weights.map((n,k)=>n*trial**k*(1-trial)**(5-k));
    let b=line(80,215,940,215);
    probs.forEach((p,k)=>{
      const x=120+k*144, h=p*160;
      b+='<rect x="'+x+'" y="'+(215-h)+'" width="79" height="'+h+'" fill="'+(k>=4?C.blue:C.line)+'"/>';
      b+=text(x+40,203-h,fmt(100*p,2)+'%')+text(x+40,241,k);
    });
    b+=text(500,275,'Number of successful starts out of five cars');
    $('batchChart').innerHTML=svg(b,'Probability distribution for the number of successful starts among five cars',292);
    $('batchMetrics').innerHTML=metric(fmt(100*probs[5],3)+'%','All five pass')+metric(fmt(100*(probs[4]+probs[5]),3)+'%','At least four pass');
    return {both,probs};
  }

  function renderLife() {
    const time=val('lTime'), failures=[25,75,100,150,175,225,275,325,400,500];
    const survivors=failures.filter(t=>t>time).length;
    out('lTime',time+' h');
    const X=t=>90+t*1.52, Y=n=>215-n*16, points=[[X(0),Y(10)]];
    let left=10;
    for(const t of failures){ points.push([X(t),Y(left)]); left--; points.push([X(t),Y(left)]); }
    points.push([X(550),Y(0)]);
    let b='';
    for(const n of [0,2,4,6,8,10])b+=line(90,Y(n),926,Y(n),'#e6edf3')+text(74,Y(n)+5,n,'end');
    for(const t of [0,100,200,300,400,500,550])b+=text(X(t),242,t);
    b+=path(points)+line(X(time),42,X(time),215,C.orange,2,'6 4')+circle(X(time),Y(survivors),C.orange,7);
    b+=text(84,23,'Pumps surviving','start')+text(505,277,'Mission end (operating hours)');
    $('lifeChart').innerHTML=svg(b,'Surviving pumps as a step function of operating time',293);
    $('lifeMetrics').innerHTML=metric(survivors+' / 10','Survived the mission')+metric(fmt(survivors/10,2),'Empirical reliability')+metric(fmt((10-survivors)/10,2),'Empirical unreliability');
    return {time,survivors};
  }

  function renderJoint() {
    const visit=val('jCost');
    out('jCost',fmt(visit,0));
    const rows=[
      ['Run to failure',0,.20*600],
      ['Replace all at 65 h',0,100],
      ['Inspect at 60 h and replace on timely detection',1,visit+.10*100+.10*600],
      ['Inspect at 60 and 75 h and replace on timely detection',1.9,1.9*visit+.20*100]
    ];
    $('jointRows').innerHTML=rows.map(([label,visits,cost])=>
      '<tr><th scope="row">'+label+'</th><td>'+fmt(visits,2)+'</td><td>'+fmt(cost,2)+'</td></tr>').join('');
    const best=Math.min(...rows.map(row=>row[2]));
    const choices=rows.filter(row=>Math.abs(row[2]-best)<1e-8).map(row=>row[0]);
    $('jointStatus').textContent='Lowest expected cost among these policies: '+choices.join(' or ')+' ('+fmt(best,2)+' units).';
    return {visit,costs:rows.map(row=>row[2]),best};
  }

  function gamma(z) {
    const p=[676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-.13857109526572012,9.984369578019572e-6,1.5056327351493116e-7];
    if(z<.5)return Math.PI/(Math.sin(Math.PI*z)*gamma(1-z));
    z-=1;let x=.99999999999980993;
    for(let i=0;i<p.length;i++)x+=p[i]/(z+i+1);
    const t=z+p.length-.5;
    return Math.sqrt(2*Math.PI)*Math.pow(t,z+.5)*Math.exp(-t)*x;
  }
  function replacementRate(age,beta,cp,cf) {
    const n=300,h=age/n,R=t=>Math.exp(-Math.pow(t/500,beta));
    let integral=R(0)+R(age);
    for(let i=1;i<n;i++)integral+=(i%2?4:2)*R(i*h);
    integral*=h/3;
    return (cp*R(age)+cf*(1-R(age)))/integral;
  }
  function renderReplacement() {
    const beta=val('rShape'),cp=val('rPlanned'),cf=val('rFailure'),age=val('rAge');
    out('rShape',fmt(beta,2));out('rPlanned',cp+' units');out('rFailure',cf+' units');out('rAge',age+' h');
    const rates=[];let best={age:50,rate:Infinity};
    for(let t=50;t<=1500;t+=5){const r=replacementRate(t,beta,cp,cf);rates.push([t,r]);if(r<best.rate)best={age:t,rate:r};}
    const failureOnly=cf/(500*gamma(1+1/beta)),chosen=replacementRate(age,beta,cp,cf);
    const noPlanned=failureOnly<=best.rate+1e-9;
    const ymax=Math.max(...rates.map(p=>p[1]),failureOnly)*1.08,ymin=0;
    const X=t=>100+(t-50)/1450*830,Y=r=>260-(r-ymin)/(ymax-ymin)*210;
    let b='';
    for(let i=0;i<=4;i++){let r=ymax*i/4;b+=line(100,Y(r),930,Y(r),'#e6edf3')+text(87,Y(r)+5,fmt(r,2),'end');}
    b+=line(100,Y(failureOnly),930,Y(failureOnly),C.muted,2,'7 5')+path(rates.map(p=>[X(p[0]),Y(p[1])]));
    b+=circle(X(age),Y(chosen),C.orange,8);
    if(!noPlanned)b+=circle(X(best.age),Y(best.rate),C.green,7);
    [50,250,500,750,1000,1250,1500].forEach(t=>b+=text(X(t),285,t));
    b+=text(22,22,'Cost units / operating h','start')+text(520,325,'Planned replacement age (h)');
    $('replacementChart').innerHTML=svg(b,'Cost rate by replacement age, with the failure-only replacement rate shown as a dashed line',340);
    $('replacementMetrics').innerHTML=metric(fmt(chosen,3),'Chosen age: cost units / h')+metric(fmt(failureOnly,3),'Failure only: cost units / h')+metric(noPlanned?'Failure only':best.age+' h','Best policy in the comparison');
    $('replacementStatus').textContent=noPlanned?'In this model, none of the searched planned ages beats replacement only at failure.':'The lowest searched age-replacement cost occurs at '+best.age+' h. Its modelled cost rate is '+fmt(best.rate,3)+' cost units per operating hour.';
    return {beta,cp,cf,age,chosen,failureOnly,best,noPlanned};
  }
  function renderAI() {
    const prevalence=val('aiPrevalence')/100,sensitivity=val('aiSensitivity')/100,fpr=val('aiFpr')/100;
    const faults=1000*prevalence,tp=faults*sensitivity,fn=faults-tp,fp=(1000-faults)*fpr,tn=1000-faults-fp;
    const precision=tp+fp>0?tp/(tp+fp):null,accuracy=(tp+tn)/1000;
    out('aiPrevalence',fmt(prevalence*100,1)+'%');out('aiSensitivity',fmt(sensitivity*100,0)+'%');out('aiFpr',fmt(fpr*100,1)+'%');
    $('aiTP').textContent=fmt(tp,1)+' true positives';$('aiFN').textContent=fmt(fn,1)+' false negatives';
    $('aiFP').textContent=fmt(fp,1)+' false positives';$('aiTN').textContent=fmt(tn,1)+' true negatives';
    $('aiMetrics').innerHTML=metric(fmt(accuracy*100,1)+'%','Overall accuracy')+metric(precision===null?'No alarms':fmt(precision*100,1)+'%','P(fault | alarm)')+metric(fmt(tp+fp,1),'Expected alarms / 1,000 assets');
    const centre=val('aiRul'),width=val('aiWidth'),lead=val('aiLead'),low=centre-width,high=centre+width;
    const early=clamp((lead-low)/(high-low)),X=t=>90+t*5.1;
    out('aiRul',centre+' h');out('aiWidth',width+' h');out('aiLead',lead+' h');
    let b='<rect x="'+X(low)+'" y="70" width="'+(X(high)-X(low))+'" height="90" fill="'+C.pale+'"/>';
    b+='<rect x="'+X(low)+'" y="70" width="'+Math.max(0,X(Math.min(high,Math.max(low,lead)))-X(low))+'" height="90" fill="'+C.red+'" opacity=".55"/>';
    b+=line(X(low),70,X(high),70,C.blue,3)+line(X(low),70,X(low),160,C.blue,2)+line(X(high),70,X(high),160,C.blue,2);
    b+=line(X(lead),40,X(lead),190,C.orange,2,'6 4')+text(X(lead),28,'Action finishes','middle',C.orange);
    [0,20,40,60,80,100,120,140,160].forEach(t=>b+=text(X(t),220,t));
    b+=text(500,265,'Remaining useful life (h)');
    $('rulChart').innerHTML=svg(b,'An assumed uniform RUL distribution with the probability of failure before action completion shaded',280);
    $('rulMetrics').innerHTML=metric(low+'–'+high+' h','Assumed uniform RUL range')+metric(fmt(early*100,1)+'%','P(RUL ≤ action completion)')+metric(lead+' h','Time until action can finish');
    return {tp,fn,fp,tn,precision,accuracy,low,high,lead,early};
  }
  const renderers={car:renderCar,process:renderProcess,probability:renderProbability,life:renderLife,quality:renderQuality,availability:renderAvailability,inspection:renderInspection,replacement:renderReplacement,ai:renderAI};
  $('qReset').onclick=()=>{$('qShift').value=0;$('qSpread').value=1;renderQuality();};
  Object.entries({process:['pMean','pSigma','pGroup'],probability:['bFlow','bStart','bTrial'],life:['lTime'],quality:['qShift','qSpread'],availability:['aFailure','aRepair'],inspection:['iInterval','iResponse','jCost'],replacement:['rShape','rPlanned','rFailure','rAge'],ai:['aiPrevalence','aiSensitivity','aiFpr','aiRul','aiWidth','aiLead']}).forEach(([name,ids])=>ids.forEach(id=>$(id).oninput=renderers[name]));

  function updateRelease() {
    $('releaseMeasurement').textContent='Measured stopping distance '+$('releaseDesign').value+' ft';
    $('releaseResult').textContent='';
  }
  function decide(accepted) {
    const passes=val('releaseDesign')<=185;
    $('releaseResult').textContent=(passes===accepted?'Correct. ':'Check the 185 ft limit. ')+
      (passes?'The revised pad meets the requirement.':'The prototype exceeds the limit.');
  }
  $('releaseDesign').onchange=updateRelease;
  $('releaseAccept').onclick=()=>decide(true);
  $('releaseDecline').onclick=()=>decide(false);
  updateRelease();
  Object.values(renderers).forEach(render=>render());
  MIEWeekOneCohort.mount($('cohortApp'));
  MIEQualitySamples.mountPads($('probability-pad-sample'));
  MIEQualitySamples.mountSpeed($('quality-speed-sample'));

})();
globalThis.MIEFocus={"pdf": "../Slides/01_Quality.pdf", "labs": [{"id": "lab-brake-case", "title": "Brake acceptance test", "slide": 6}, {"id": "lab-car", "title": "Car specification", "slide": 26}, {"id": "lab-quality", "title": "Acceptance sample", "slide": 39}, {"id": "lab-process", "title": "Process control", "slide": 41}, {"id": "lab-probability", "title": "Probability and combined tests", "slide": 34}, {"id": "lab-cohort", "title": "Who is in the denominator?", "slide": 36}, {"id": "lab-life", "title": "Survival", "slide": 45}, {"id": "lab-availability", "title": "Availability", "slide": 47}, {"id": "lab-replacement", "title": "Replacement", "slide": 55}, {"id": "lab-inspection", "title": "Inspection policies", "slide": 57}, {"id": "lab-ai", "title": "AI and remaining life", "slide": 61}]};
(() => {
  const {pdf, labs, launch} = globalThis.MIEFocus;
  const picker = document.getElementById('activity-picker');
  const slide = document.getElementById('activity-slide');
  for (const {id,title} of labs) picker.add(new Option(title,id));
  function show() {
    const current = labs.find(lab=>'#'+lab.id===location.hash) || labs[0];
    picker.value = current.id;
    for (const lab of labs) document.getElementById('focus-'+lab.id).hidden = lab.id!==current.id;
    slide.href = pdf+'#page='+current.slide;
    slide.textContent = 'PDF slide '+current.slide+' ↗';
    if (launch) launch(current.id);
    document.title = current.title+' · MIE1721H';
  }
  picker.addEventListener('change',()=>{location.hash=picker.value;});
  addEventListener('hashchange',show);
  show();
})();

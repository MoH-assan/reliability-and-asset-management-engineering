globalThis.MIEActivities=[];
(() => {
  'use strict';

  const activities = globalThis.MIEActivities;
  const num = (id, label, unit, min, max, step, value) => ({id, label, unit, min, max, step, value});
  const pick = (id, label, choices, value) => ({
    id, label, options: choices.map(([key, text]) => ({value: key, label: text})), value
  });
  const pct = (v, digits = 2) => (100 * v).toFixed(digits) + '%';
  const money = v => '$' + v.toLocaleString('en-CA', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const metric = (label, value) => ({label, value});
  const toFraction = v => v / 100;
  const rate = (events, exposure) => events / exposure;
  const range = (a, b, count) => Array.from({length: count}, (_, i) => a + i * (b - a) / (count - 1));
  const lin = (name, x, fn) => ({name, points: x.map(t => [t, fn(t)])});
  const acceptable = (actual, target) => actual + 1e-12 >= target;

  // For at most three independent pumps the survivor count can be enumerated directly.
  function workingCounts(n, p) {
    const coeff = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1]][n];
    return coeff.map((c, k) => c * p ** k * (1 - p) ** (n - k));
  }

  activities.push({
    week: 3, id: 'pump-voting', title: 'Which pumps can carry the duty?', slide: 15,
    case: 'One pump supplies 60 L/min. All active pumps share a feeder. Pump successes over the four-hour mission are independent given a live feeder. A service interruption ends the mission.',
    question: 'If the required flow doubles, how many surviving pumps does the aquarium need?',
    controls: [
      num('count', 'Active pumps installed', 'pumps', 1, 3, 1, 3),
      pick('flow', 'Required flow', [['60','60 L/min'], ['120','120 L/min']], '120'),
      num('supply', 'Feeder mission success', '%', 0, 100, 0.1, 98),
      num('pump', 'Pump success given a live feeder', '%', 0, 100, 1, 90)
    ],
    compute(v) {
      const n = v.count, required = Number(v.flow) / 60, supply = toFraction(v.supply);
      const probs = workingCounts(n, toFraction(v.pump));
      const group = probs.slice(required).reduce((sum, x) => sum + x, 0);
      const service = supply * group;
      return {
        metrics: [metric('Needed pumps', String(required)), metric('Group success given supply', pct(group)),
          metric('Mission success', pct(service))],
        headers: ['Working pumps', 'Chance given supply', 'Flow delivered', 'Meets duty?'],
        rows: probs.map((pr,k) => [String(k), pct(pr), k * 60 + ' L/min', k >= required ? 'Yes' : 'No']),
        finding: 'The shared supply can fail on ' + pct(1-supply) + ' of missions. With the supply live, the group misses the requested flow on ' + pct(1-group) + ' of missions.',
        decision: required > n ? 'Increase installed capacity before claiming this duty.' : 'Use ' + required + ' out of ' + n + ' as the success criterion for this flow.'
      };
    }
  });

  activities.push({
    week: 3, id: 'common-trip', title: 'Which upgrade protects both pumps?', slide: 19,
    case: 'The aquarium needs one healthy pump for four hours. The feeder succeeds with probability 0.98. Each pump succeeds with probability 0.90 conditional on a live feeder and no shared trip. A shared trip stops every pump.',
    question: 'Will adding another identical pump or qualifying diverse controls meet the service target?',
    controls: [
      num('trip','Original common-trip chance','%',0,100,0.1,3),
      num('diverse','Common-trip chance with diverse controls','%',0,100,0.1,0.5),
      num('target','Required mission success','%',0,100,0.1,96)
    ],
    compute(v) {
      const target = toFraction(v.target), q = toFraction(v.trip), qd = toFraction(v.diverse);
      const options = [['Keep two pumps',2,q,0], ['Add a third pump',3,q,2000], ['Qualify diverse controls',2,qd,4000]];
      const rows = options.map(([name,n,c,cost]) => {
        const reliability = 0.98 * (1-c) * (1 - 0.1 ** n);
        return {name,cost,reliability,met:acceptable(reliability,target)};
      });
      const best = rows.find(r => r.met);
      const allowed = 1 - target / (0.98 * 0.99);
      return {
        metrics: [metric('Two-pump ceiling without shared trips', pct(0.98*0.99)),
          metric('Maximum trip chance for two pumps', allowed < 0 ? 'Target infeasible' : pct(allowed))],
        headers: ['Option', 'P(complete mission)', 'Added cost', 'Meets target?'],
        rows: rows.map(r => [r.name, pct(r.reliability), money(r.cost), r.met ? 'Yes' : 'No']),
        finding: 'Each option multiplies feeder survival, common-trip survival and the probability at least one pump completes its duty. Common-trip probability is conditional on the feeder staying live.',
        decision: best ? 'Choose the least-cost feasible option: ' + best.name + '.' : 'None of these three proposals meets the target. Investigate the supply or a different architecture.'
      };
    }
  });

  activities.push({
    week: 3, id: 'cold-standby', title: 'Can the cold spare take over?', slide: 17,
    case: 'One running pump and one cold spare share a live feeder. Running lifetimes are exponential with equal hazard. The spare does not age in standby. A buffer maintains flow during a covered transfer.',
    question: 'How much of the perfect-switch benefit will the actual transfer deliver?',
    controls: [
      num('lambda','Running hazard','per h',0,0.1,0.001,0.025),
      num('hours','Mission duration','h',0,24,1,4),
      num('coverage','Transfer succeeds in time','%',0,100,1,95)
    ],
    compute(v) {
      const c = toFraction(v.coverage), z = v.lambda * v.hours;
      const primary = Math.exp(-z), one = z * primary;
      const model = (t,cov) => Math.exp(-v.lambda*t)*(1+cov*v.lambda*t);
      const ticks = range(0,Math.max(4,v.hours),17);
      return {
        metrics: [metric('Single running pump',pct(primary,3)), metric('With the actual transfer',pct(primary+c*one,3)),
          metric('With a perfect transfer',pct(primary+one,3))],
        headers: ['Mutually exclusive success event','Probability'],
        rows: [['No running failure',pct(primary,3)],['One running failure and timely transfer',pct(c*one,3)]],
        chart: {x:'Mission duration (h)', y:'Service survival (%)',
          series:[lin('Primary only',ticks,t=>100*model(t,0)),lin('Actual transfer',ticks,t=>100*model(t,c))]},
        finding: 'A spare earns credit only for a single running failure followed by timely transfer. The uncovered portion of that potential benefit is ' + pct((1-c)*one,3) + ' of missions.',
        decision: 'Use the actual-transfer result only when the transfer time and buffer have been qualified.'
      };
    }
  });

  const events = [
    [100,1,'Hot'],[120,0,'Hot'],[160,1,'Hot'],[180,0,'Hot'],
    [240,1,'Mild'],[250,0,'Mild'],[270,0,'Mild'],[280,0,'Mild']
  ];
  function observedSteps(records) {
    // Failures use the risk set immediately before their age. Withdrawals act afterward.
    let n = records.length, s = 1;
    const result = [];
    const ages = [...new Set(records.map(row=>row[0]))].sort((a,b)=>a-b);
    for (const age of ages) {
      const atAge = records.filter(row=>row[0] === age);
      const d = atAge.reduce((sum,row)=>sum+row[1],0), withdrawn=atAge.length-d;
      const before = s;
      if (d) s *= 1 - d/n;
      result.push({age,n,d,withdrawn,before,s});
      n -= atAge.length;
    }
    return result;
  }
  function survivalAt(steps,t) {
    return steps.reduce((s,r)=> r.age<=t ? r.s : s,1);
  }
  function stepPoints(steps) {
    const points = [[0,100]];
    for (const r of steps) {
      points.push([r.age,100*r.before]);
      if(r.d) points.push([r.age,100*r.s]);
    }
    return points;
  }

  activities.push({
    week: 4, id: 'seal-risk-sets', title: 'Reconstruct eight seal lifetimes', slide: 10,
    case: 'Hot-duty records are 100 F, 120 C, 160 F and 180 C. Mild-duty records are 240 F, 250 C, 270 C and 280 C, in operating hours. F is first leak and C is a scheduled exit while still passing. The two log entries below can be reclassified.',
    question: 'Which log entries cause survival to drop, and who remains at risk after withdrawal?',
    controls: [
      pick('s120','Record at 120 h',[['C','Still passing (C)'],['F','First leak (F)']],'C'),
      pick('s240','Record at 240 h',[['F','First leak (F)'],['C','Still passing (C)']],'F'),
      num('age','Read survival at age','h',0,280,1,240)
    ],
    compute(v) {
      const records = events.map(([t,d,duty]) => [t,t===120 ? Number(v.s120==='F') : t===240 ? Number(v.s240==='F') : d,duty]);
      const steps=observedSteps(records), s=survivalAt(steps,v.age);
      const atRisk=records.filter(r=>r[0]>=v.age).length;
      return {
        metrics:[metric('Survival through '+v.age+' h',pct(s,3)), metric('Under observation just before '+v.age+' h',String(atRisk))],
        headers:['Age (h)','Risk set','Leaks / exits','Survival through age'],
        rows:steps.map(r=>[String(r.age),String(r.n),r.d+' / '+r.withdrawn,pct(r.s,3)]),
        chart:{x:'Operating age (h)',y:'Survival (%)',yDomain:[0,100],series:[
          {name:'Risk-set estimate',points:stepPoints(steps),dots:false},
          {name:'Censored',marker:'plus',points:steps.filter(r=>r.withdrawn).map(r=>[r.age,100*r.s])}
        ]},
        finding:'At a leak, multiply survival by (risk set − leaks)/risk set. A still-passing withdrawal contributes service up to its exit and leaves the survival curve flat at that age.',
        decision:'Use this descriptive survival estimate for comparable seals when withdrawals are independent of future leakage.'
      };
    }
  });

  activities.push({
    week: 4, id: 'seal-duty', title: 'Price the risk until the next visit', slide: 16,
    case: 'Hot-duty seals had two leaks in 560 observed running hours and were observed up to age 180 h. Mild seals had one leak in 1,040 h and were observed up to age 280 h. Maya can inspect early if the risk to her next visit exceeds a threshold.',
    question:'Would the same visit date be defensible for a hot-duty seal and a mild-duty seal?',
    controls:[
      pick('duty','Seal duty',[['Hot','Hot'],['Mild','Mild'],['Pooled','Pooled fleet']],'Hot'),
      num('age','Current operating age','h',0,300,1,160),
      num('horizon','Hours to appointment','h',0,200,1,80),
      num('limit','Risk trigger','%',0,100,1,15)
    ],
    compute(v) {
      const fits=[['Hot',2,560,180],['Mild',1,1040,280],['Pooled',3,1600,280]].map(([d,k,e,end])=>{
        const lambda=rate(k,e);
        return {d,k,e,end,lambda,risk:-Math.expm1(-lambda*v.horizon)};
      });
      const chosen=fits.find(r=>r.d===v.duty), beyond=v.age+v.horizon>chosen.end;
      const riskAt=h=>-100*Math.expm1(-chosen.lambda*h);
      return {
        metrics:[metric('Selected hazard',chosen.lambda.toFixed(6)+' /h'),
          metric('Age at appointment',(v.age+v.horizon)+' h'),metric('Risk before appointment',pct(chosen.risk))],
        headers:['Fit','Leaks / exposure','Hazard per h','Risk to visit'],
        rows:fits.map(r=>[r.d,r.k+' / '+r.e+' h',r.lambda.toFixed(6),pct(r.risk)]),
        chart:{x:'Time from now (h)',y:'Conditional failure risk (%)',
          series:[lin(v.duty+' forecast',range(0,Math.max(v.horizon,40),17),riskAt)]},
        finding:'The constant-hazard model gives 1 − exp(−λh) for h future operating hours. '+(beyond?'The selected appointment extrapolates beyond the observed ages for this duty.':'The appointment age is within the observed age range.')+' These rates are based on only '+chosen.k+' observed leak'+(chosen.k===1?'':'s')+'.',
        decision:chosen.risk>toFraction(v.limit)+1e-12 ? 'Request an earlier check under this risk rule.' : 'Keep the appointment under this risk rule and record the next reading.'
      };
    }
  });


  // Standard normal approximation (absolute error below 8e-8).
  function normalCDF(z) {
    if (z === 0) return 0.5;
    const a=Math.abs(z), t=1/(1+0.2316419*a);
    const poly=t*(0.319381530+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
    const tail=Math.exp(-0.5*a*a)*poly/Math.sqrt(2*Math.PI);
    return z>0 ? 1-tail : tail;
  }
  function clearance(mean,sd) {
    if(sd===0) return {
      low:mean<0.15-1e-10?1:0,
      high:mean>0.25+1e-10?1:0,
      pass:mean>=0.15-1e-10 && mean<=0.25+1e-10?1:0
    };
    const low=normalCDF((0.15-mean)/sd), high=normalCDF((mean-0.25)/sd);
    return {low,high,pass:Math.max(0,1-low-high)};
  }

  activities.push({
    week:5,id:'seal-clearance',title:'Will the assembly still fit when hot?',slide:8,
    case:'The nominal bore is 52.20 mm and shaft is 52.00 mm. Diametral clearance must be 0.15 to 0.25 mm inclusive. Bore and shaft dimensions have independent normal errors. In service the shaft can expand relative to the bore.',
    question:'Which loses more acceptable assemblies: relative expansion or manufacturing spread?',
    controls:[
      num('boreSD','Bore diameter SD','mm',0,0.05,0.001,0.020),
      num('shaftSD','Shaft diameter SD','mm',0,0.05,0.001,0.015),
      num('expansion','Relative shaft expansion','mm',0,0.08,0.001,0.040)
    ],
    compute(v) {
      const sd=Math.hypot(v.boreSD,v.shaftSD), mean=0.2-v.expansion;
      const fits=[['Assembly',0.2,clearance(0.2,sd)],['In service',mean,clearance(mean,sd)]];
      return {
        metrics:[metric('Combined clearance SD',sd.toFixed(4)+' mm'),metric('Mean in service',mean.toFixed(3)+' mm'),
          metric('In-service conformance',pct(fits[1][2].pass))],
        headers:['Duty','Below 0.15 mm','Within limits','Above 0.25 mm'],
        rows:fits.map(([d,,r])=>[d,pct(r.low),pct(r.pass),pct(r.high)]),
        chart:{x:'Relative shaft expansion (mm)',y:'Conforming assemblies (%)',
          series:[lin('Conformance',range(0,.08,41),e=>100*clearance(.2-e,sd).pass)]},
        finding:'Independent dimensional variances add even though clearance is bore minus shaft. Expansion shifts the mean by '+v.expansion.toFixed(3)+' mm. '+(sd===0?'Zero variation makes the fixed clearance either inside or outside the inclusive limits.':'The tolerance limits remain fixed as the distribution shifts.'),
        decision:'Measure the same assemblies under both stabilized conditions before releasing the design for hot duty.'
      };
    }
  });

  function stressRisk(strength,demand) {
    return normalCDF((demand-strength)/10);
  }
  activities.push({
    week:5,id:'seal-strength',title:'What is the stronger material worth?',slide:14,
    case:'Each seal experiences one peak pressure cycle. Mild and hot loads have means 82 and 90 MPa and SD 8 MPa. Strength has SD 6 MPa, independent of load. Compare current mean strength of 100 MPa with the proposed material.',
    question:'How much premium is justified by the predicted reduction in failed demands?',
    controls:[
      num('hot','Share of hot-duty seals','%',0,100,1,20),
      num('strength','Proposed mean strength','MPa',96,115,1,108),
      num('premium','Proposed material premium','$ / seal',0,250,1,50),
      num('loss','Consequence of one failed demand','$',0,5000,10,2000)
    ],
    compute(v) {
      const h=toFraction(v.hot);
      const design=(s,cost)=>{
        const mild=stressRisk(s,82),hot=stressRisk(s,90),risk=(1-h)*mild+h*hot;
        return {mild,hot,risk,cost:cost+v.loss*risk};
      };
      const base=design(100,0),proposal=design(v.strength,v.premium);
      const saving=base.cost-proposal.cost,avoided=(base.risk-proposal.risk)*v.loss;
      return {
        metrics:[metric('Current cost per seal',money(base.cost)),metric('Proposed cost per seal',money(proposal.cost)),
          metric('Break-even premium',money(avoided))],
        headers:['Material','Mild failure risk','Hot failure risk','Duty-weighted risk'],
        rows:[['Current',base],['Proposed',proposal]].map(([n,x])=>[n,pct(x.mild),pct(x.hot),pct(x.risk)]),
        finding:'Failure occurs when the normal strength margin is below zero. The margin SD is 10 MPa. The mix-weighted consequence saving before paying the premium is '+money(avoided)+' per seal.',
        decision:Math.abs(saving)<1e-8?'The proposals tie at this premium.':saving>0?'Choose the proposed material. Its expected saving is '+money(saving)+' per seal.':'Keep the current material. The proposal adds '+money(-saving)+' per seal.'
      };
    }
  });

  function acceptLot(n,c,p) {
    if (c>=n || p===0) return 1;
    if (p===1) return 0;
    const zero=(1-p)**n;
    return c===0 ? zero : Math.min(1,zero+n*p*(1-p)**(n-1));
  }
  activities.push({
    week:5,id:'lot-and-mission',title:'Release a lot and demonstrate a mission',slide:18,
    case:'The buyer regards 1% defectives as a good-quality lot and 15% as a bad lot. A large-lot binomial sample accepts zero or one defective according to the chosen rule. A separate life demonstration observes zero failures over independent complete missions.',
    question:'Can the shop protect the buyer at lot release and demonstrate a mission failure probability no greater than 5%?',
    controls:[
      num('sample','Pieces drawn from lot','pieces',1,100,1,20),
      pick('allowed','Maximum defectives accepted',[['0','Zero'],['1','One']],'0'),
      num('missions','Separate failure-free missions','missions',1,150,1,20),
      num('confidence','One-sided confidence','%',80,99,1,95)
    ],
    compute(v) {
      const c=Number(v.allowed), good=acceptLot(v.sample,c,.01), bad=acceptLot(v.sample,c,.15);
      const alpha=1-toFraction(v.confidence),upper=-Math.expm1(Math.log(alpha)/v.missions);
      const needed=Math.ceil(Math.log(alpha)/Math.log(.95));
      return {
        metrics:[metric('Reject a good-quality lot',pct(1-good)),metric('Accept a bad lot',pct(bad)),
          metric('Mission failure upper bound',pct(upper))],
        headers:['Evidence','Decision criterion','Result'],
        rows:[['Lot draw','P(accept a 15%-defective lot) ≤ 5%',bad<=.05?'Buyer limit met':'Buyer limit missed'],
          ['Mission trial','Upper bound for failure ≤ 5%',upper<=.05?'Demonstrated':'More independent missions needed'],
          ['Mission trial','Failure-free sample needed',needed+' at '+v.confidence+'% confidence']],
        chart:{x:'Defective share of incoming lot (%)',y:'Lot acceptance probability (%)',
          series:[lin('Sampling rule',range(0,40,41),p=>100*acceptLot(v.sample,c,p/100))]},
        finding:'A dimensional lot sample supports a release decision. The mission bound 1 − α^(1/n) uses an independent failure-free life trial of the specified duration and duty.',
        decision:'Apply the lot and mission criteria to their respective evidence before approving both claims.'
      };
    }
  });

  const tickets=[[60,63,68],[130,138,142],[180,181,184]];
  function stateHistory(durations) {
    const points=[[0,1]];
    durations.forEach(([start,,down])=>{
      if(down>0) points.push([start,1],[start,0],[start+down,0],[start+down,1]);
    });
    points.push([200,1]);
    return points;
  }

  activities.push({
    week:6,id:'service-tickets',title:'Replay Sam’s three service tickets',slide:9,
    case:'Over 200 required hours, service was lost at 60, 130 and 180 h. Work began at 63, 138 and 181 h. Service resumed at 68, 142 and 184 h. Treat the three incident starts as a fixed historical replay when shortening delays.',
    question:'How much service can the mechanic recover by reducing waiting or hands-on time?',
    controls:[
      num('wait','Reduction in waiting time','%',0,100,5,0),
      num('work','Reduction in repair and return test','%',0,100,5,0),
      num('deadline','Restoration deadline','h',0,15,0.5,6)
    ],
    compute(v) {
      const result=tickets.map(([a,b,c])=>{
        const wait=(b-a)*(1-toFraction(v.wait)),work=(c-b)*(1-toFraction(v.work));
        return [a,wait,wait+work,work];
      });
      const down=result.reduce((s,r)=>s+r[2],0), n=result.filter(r=>r[2]<=v.deadline+1e-10).length;
      return {
        metrics:[metric('Observed availability',pct((200-down)/200)),metric('Hours recovered',(24-down).toFixed(2)+' h'),
          metric('Restored by deadline',n+' of 3')],
        headers:['Loss time','Wait','Active work','Return time'],
        rows:result.map(([a,w,d,work])=>[a+' h',w.toFixed(2)+' h',work.toFixed(2)+' h',(a+d).toFixed(2)+' h']),
        chart:{x:'Required time (h)',y:'Service state (0 down, 1 up)',series:[{name:'Line service',points:stateHistory(result)}]},
        finding:'The complete restoration clock includes waiting, repair and return testing. Total downtime is '+down.toFixed(2)+' h over the original 200 h window. This replay keeps the same incident starts.',
        decision:'Use '+pct(n/3,1)+' as the observed fraction returned by '+v.deadline+' h for these three tickets.'
      };
    }
  });

  activities.push({
    week:6,id:'availability-budget',title:'Choose the service proposal',slide:14,
    case:'Mean uptime and full outage are 60 h and 8 h. The stronger seal changes mean uptime to 90 h for $2,500 per 1,000 required hours. The on-site spare changes mean outage for a separately quoted charge. Compare alternatives on the same service horizon.',
    question:'Which proposal meets the service requirement at the smallest expected cost?',
    controls:[
      num('target','Minimum long-run availability','%',80,100,0.1,93),
      num('loss','Value of a lost service hour','$ / h',0,300,5,100),
      num('spareDown','Mean outage with the spare','h',0,12,0.25,4),
      num('spareCost','Spare charge per 1,000 h','$',0,15000,50,6000)
    ],
    compute(v) {
      const required=toFraction(v.target);
      const options=[['Current line',60,8,0],['Stronger seal',90,8,2500],['On-site spare',60,v.spareDown,v.spareCost]];
      const ledger=options.map(([name,u,d,charge])=>{
        const a=u/(u+d),lost=1000*(1-a);
        return {name,a,lost,cost:charge+v.loss*lost,meets:acceptable(a,required)};
      });
      const qualifying=ledger.filter(x=>x.meets).sort((a,b)=>a.cost-b.cost);
      const cheapest=Math.min(...ledger.map(x=>x.cost));
      const best=qualifying.length?qualifying.filter(x=>Math.abs(x.cost-qualifying[0].cost)<1e-8):[];
      return {
        metrics:[metric('Unconstrained minimum cost',money(cheapest)),metric('Feasible proposals',String(qualifying.length)),
          metric('Largest permissible outage at 60 h mean uptime',(60*(1/required-1)).toFixed(2)+' h')],
        headers:['Proposal','Availability / feasible?','Lost h per 1,000','Total per 1,000 h'],
        rows:ledger.map(x=>[x.name,pct(x.a)+' / '+(x.meets?'Yes':'No'),x.lost.toFixed(2),money(x.cost)]),
        finding:'For regenerative cycles with finite means, A = mean uptime / (mean uptime + mean outage). Add the project charge to the value of lost required service. A minimum availability is a constraint.',
        decision:best.length?'Lowest-cost feasible: '+best.map(x=>x.name).join(' and ')+', '+money(best[0].cost)+' per 1,000 required hours.':'The service target is beyond every proposal at these settings.'
      };
    }
  });
})();


(function () {
  "use strict";

  const money = (amount, digits = 2) =>
    amount.toLocaleString("en-CA", {style:"currency", currency:"CAD", minimumFractionDigits:digits, maximumFractionDigits:digits});
  const percent = (fraction, digits = 1) => (100 * fraction).toFixed(digits) + "%";
  const input = (id, label, unit, min, max, step, value) => ({id, label, unit, min, max, step, value});
  const metric = (label, value) => ({label, value});
  const sameCost = (a, b) => Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(a), Math.abs(b));
  const choices = (rows, cost) => {
    const best = Math.min(...rows.map(cost));
    return rows.filter(row => sameCost(cost(row), best));
  };
  const choose = (id, label, options, value) => ({
    id, label, options: options.map(([value, label]) => ({value, label})), value
  });

  // Each run starts with a purchase at zero and ends with a sale at year end.
  function challenger(price, rate, resale3) {
    const operating = [5000, 7000, 11000, 18000, 28000];
    const resale = [45000, 37000, resale3, 21000, 12000];
    let runningPV = 0;
    let annuityPV = 0;
    return operating.map((expense, index) => {
      const age = index + 1;
      const factor = (1 + rate) ** -age;
      runningPV += expense * factor;
      annuityPV += factor;
      const cyclePV = price + runningPV - resale[index] * factor;
      return {age, runningPV, salePV: resale[index] * factor, cyclePV, eac: cyclePV / annuityPV};
    });
  }

  globalThis.MIEActivities.push({
    week: 7, id: "capital-life", title: "Choose the skid's economic life", slide: 11,
    case: "Nadia needs continuing cooling service. Annual operating bills are $5k, $7k, $11k, $18k and $28k; the corresponding year-end resale values are $45k, $37k, the adjustable year-three quote, $21k and $12k.",
    question: "How far can the year-three resale bid fall before a different age minimizes annual cost?",
    controls: [
      input("price", "Purchase price today", "$", 50000, 80000, 1000, 60000),
      input("rate", "Real annual discount rate", "%", 0, 20, 0.5, 8),
      input("resale3", "Year-three resale bid", "$", 22000, 36000, 100, 30000)
    ],
    compute(v) {
      const options = challenger(v.price, v.rate / 100, v.resale3);
      const best = choices(options, r => r.eac);
      const alternate = choices(options.filter(r => r.age !== 3), r => r.eac)[0];
      const r = v.rate / 100;
      const annuity3 = [1,2,3].reduce((s, t) => s + (1 + r) ** -t, 0);
      const threshold = v.resale3 + (options[2].eac - alternate.eac) * annuity3 * (1 + r) ** 3;
      const ages = best.map(o => o.age).join(" or ");
      return {
        metrics: [metric("Lowest annual cost", money(best[0].eac) + "/yr"),
                  metric("Best service life", ages + " yr"),
                  metric("Year-three resale at break-even", money(threshold))],
        headers: ["Age (yr)", "Operating PV", "Resale PV credit", "Cycle PV", "Cost/year"],
        rows: options.map(o => [o.age, money(o.runningPV), money(o.salePV), money(o.cyclePV), money(o.eac)]),
        chart: {x: "Replacement age (yr)", y: "Equivalent annual cost ($/yr)",
                series: [{name: "Challenger", points: options.map(o => [o.age, o.eac])}]},
        finding: "At a year-three bid of " + money(threshold) + ", the three-year cycle ties the best alternative (" + alternate.age + " yr). A higher bid favours year three. Purchase, service duty and the other resale bids are held fixed for this comparison.",
        decision: "Select " + ages + " years among the five repeatable service lives at the current quotes."
      };
    }
  });

  globalThis.MIEActivities.push({
    week: 7, id: "defender-horizon", title: "Keep the old skid or retire it?", slide: 19,
    case: "The defender sells for $22k now, $17k in one year or $11k at retirement in two years; year-two operation costs $19k. The $60k challenger's five annual operating bills are $5k/$7k/$11k/$18k/$28k, with resale bids $45k/$37k/$30k/$21k/$12k.",
    question: "Can the same bids support different retirement dates when cooling service has a firm end date?",
    controls: [
      choose("horizon", "Required cooling service", [["ongoing","Continuing operation"],["closure","Ends in two years"]], "ongoing"),
      input("rate", "Real annual discount rate", "%", 0, 20, 0.5, 8),
      input("oldbill", "Defender year-one operating bill", "$", 7000, 24000, 250, 13000)
    ],
    compute(v) {
      const r = v.rate / 100;
      const d = 1 / (1 + r);
      const candidate = challenger(60000, r, 30000);
      const eac = Math.min(...candidate.map(o => o.eac));
      const m1 = 22000 * (1 + r) + v.oldbill - 17000;
      const m2 = 17000 * (1 + r) + 19000 - 11000;
      let options, headers, findings;
      if (v.horizon === "ongoing") {
        // Subtract the same continuing challenger from every option. This also
        // works at i=0 without assigning an infinite PV to perpetual service.
        options = [
          ["Replace now", 0, "Begin a repeatable challenger cycle."],
          ["Keep one year", (m1 - eac) * d, "Then begin a challenger cycle."],
          ["Keep two years", (m1 - eac) * d + (m2 - eac) * d ** 2, "Replace at mandatory retirement."]
        ];
        headers = ["Plan", "PV difference from replacing now", "After the defender"];
        findings = "The first and second marginal retention costs are " + money(m1) + " and " + money(m2) + " at their year ends. Compare each complete retention path with continuing challenger service at " + money(eac) + "/year.";
      } else {
        const newOneYear = candidate[0].eac;
        options = [
          ["Replace now, keep new for two", candidate[1].cyclePV, "Sell the new skid after two years."],
          ["Replace now, use two one-year skids", candidate[0].cyclePV * (1 + d), "Sell and renew after year one."],
          ["Keep one year", m1 * d + newOneYear * d ** 2, "Use the challenger for year two."],
          ["Keep two years", m1 * d + m2 * d ** 2, "Sell the defender at closure."]
        ];
        headers = ["Plan", "Two-year present cost", "Terminal treatment"];
        findings = "All plans deliver two years and credit the final sale. The table includes the existing skid's $22,000 opportunity value on a common basis. Subtract $22,000 from every row for the equivalent net cash budget.";
      }
      const winners = choices(options, row => row[1]);
      return {
        metrics: [metric("Defender year one", money(m1)), metric("Defender year two", money(m2)),
                  metric("Repeatable challenger", money(eac) + "/yr")],
        headers, rows: options.map(row => [row[0], money(row[1]), row[2]]),
        finding: findings,
        decision: "Lowest-cost plan" + (winners.length > 1 ? "s: " : ": ") + winners.map(o => o[0]).join(" / ") + "."
      };
    }
  });

  function filterPlan(weeks, price, energyScale, maxRun) {
    const energy = [10,30,60,110];
    const runCost = [0];
    for (let k = 1; k <= maxRun; k++) {
      runCost[k] = (k === 1 ? price : runCost[k-1]) + energy[k-1] * energyScale;
    }
    const ledger = [{cost:0, first:[], ways:1}];
    for (let t = 1; t <= weeks; t++) {
      const trials = [];
      for (let k = 1; k <= Math.min(t,maxRun); k++) {
        trials.push({k, value: runCost[k] + ledger[t-k].cost});
      }
      const best = choices(trials, trial => trial.value);
      ledger.push({cost: best[0].value, first: best.map(trial => trial.k),
                   ways: best.reduce((sum, trial) => sum + ledger[t-trial.k].ways, 0)});
    }
    return {runCost, ledger};
  }

  globalThis.MIEActivities.push({
    week: 8, id: "filter-campaign", title: "Schedule filters for the full campaign", slide: 6,
    case: "A fresh filter incurs its purchase charge at the start of each run, including the first. Excess energy costs in weeks 1–4 of a run are $10, $30, $60 and $110 before the energy-price adjustment. No failures or terminal credit occur.",
    question: "Which first runs can start a least-cost schedule that fills the entire campaign?",
    controls: [
      input("weeks", "Campaign length", "weeks", 1, 10, 1, 5),
      input("filter", "Fresh filter price", "$", 0, 240, 5, 90),
      input("energy", "Energy price relative to case", "%", 25, 200, 5, 100),
      input("maxRun", "Longest permitted run", "weeks", 1, 4, 1, 4)
    ],
    compute(v) {
      const {runCost,ledger} = filterPlan(v.weeks,v.filter,v.energy/100,v.maxRun);
      const last = ledger[v.weeks];
      let t = v.weeks;
      const path = [];
      while (t > 0) {
        const k = ledger[t].first[0];
        path.push(k); t -= k;
      }
      return {
        metrics: [metric("Minimum campaign cost", money(last.cost)), metric("Optimal ordered schedules", last.ways),
                  metric("First run options", last.first.join(" or ") + " wk")],
        headers: ["Weeks to cover", "Best campaign cost", "Optimal first run(s)"],
        rows: ledger.map((row,t) => [t,money(row.cost),row.first.length ? row.first.join(" or ") + " wk" : "Campaign complete"]),
        chart: {x: "Filter run length (weeks)", y: "Cost of one run ($)",
                series: [{name:"Filter and energy", points:runCost.slice(1).map((value,k) => [k+1,value])}]},
        finding: "For each remaining horizon t, compare the price of each feasible first run k plus the least cost already found for the remaining t − k weeks. Each change restarts the energy profile at week one.",
        decision: "One least-cost sequence is " + path.join(" + ") + " weeks. " +
          (last.ways > 1 ? "There are " + last.ways + " ordered schedules at this same cost." : "It is the unique minimum on this grid.")
      };
    }
  });

  const sealSurvival = age => age <= 0 ? 1 : age >= 12 ? 0 : 1 - (age / 12) ** 2;
  function agePolicy(age, planned, failure) {
    const survive = sealSurvival(age);
    const length = age - age ** 3 / 432;
    const cost = planned * survive + failure * (1 - survive);
    return {age, survive, length, cost, rate: cost/length};
  }

  globalThis.MIEActivities.push({
    week: 8, id: "seal-renewal", title: "Book a seal age or wait for failure", slide: 17,
    case: "An as-new seal has R(t) = 1 − (t/12)² for ages from 0 to 12 operating months. Each planned or breakdown replacement starts a new age clock. The denominator is operating service; the job charges already include lost service.",
    question: "Which whole-month booking minimizes cost per operating month as job prices change?",
    controls: [
      input("planned", "Planned replacement bill", "$", 30, 600, 10, 180),
      input("failure", "Breakdown replacement bill", "$", 100, 1600, 20, 900),
      input("age", "Booking to examine", "months", 1, 12, 1, 6)
    ],
    compute(v) {
      const options = Array.from({length:12}, (_,i) => agePolicy(i+1,v.planned,v.failure));
      const selected = options[v.age-1];
      const best = choices(options, o => o.rate);
      const name = a => a === 12 ? "failure only (age 12)" : "age " + a;
      return {
        metrics: [metric("Reaches selected booking", percent(selected.survive)),
                  metric("Service per selected cycle", selected.length.toFixed(3) + " mo"),
                  metric("Selected cost rate", money(selected.rate) + "/mo")],
        headers: ["Booking / policy", "Mean bill/cycle", "Operating months/cycle", "Cost/month"],
        rows: options.map(o => [name(o.age),money(o.cost),o.length.toFixed(3),money(o.rate)]),
        chart:{x:"Planned age (operating months)", y:"Long-run cost ($/operating month)",
               series:[{name:"Age policy", points:options.map(o=>[o.age,o.rate])},
                       {name:"Failure only",points:[[1,options[11].rate],[12,options[11].rate]]}]},
        finding: "At " + v.age + " months, " + percent(1-selected.survive) + " fail before booking. The selected rate divides " + money(selected.cost) + " by " + selected.length.toFixed(3) + " months of expected service. Age 12 coincides with failure-only replacement for this bounded life law.",
        decision: "The lowest rate is " + money(best[0].rate) + "/month at " + best.map(o => name(o.age)).join(" or ") + "."
      };
    }
  });

  globalThis.MIEActivities.push({
    week: 8, id: "seal-residual-life", title: "Forecast a seal already in service", slide: 11,
    case: "The seal has survived to its recorded age on the original duty, without a preventive replacement. Use R(t) = 1 − (t/12)² on 0–12 operating months and zero beyond 12.",
    question: "What fraction of the seals still running today can last until the requested future booking?",
    controls: [input("age","Current operating age","months",0,11.5,0.5,4),
               input("ahead","Time to proposed booking","months",0,12,0.5,6)],
    compute(v) {
      const base = sealSurvival(v.age);
      const next = sealSurvival(v.age + v.ahead);
      const cond = next / base;
      const median = Math.sqrt((144 + v.age ** 2)/2) - v.age;
      const remaining = 12 - v.age;
      const points = Array.from({length:33},(_,i)=>{
        const y = remaining*i/32;
        return [y, sealSurvival(v.age+y)/base];
      });
      return {
        metrics: [metric("Mission survival given current age", percent(cond,3)),
                  metric("Conditional median life remaining", median.toFixed(2) + " mo"),
                  metric("Risk before booking", percent(1-cond,3))],
        headers:["Quantity","Value","Population / clock"],
        rows:[["R(current age)",percent(base,3),"From original installation"],
              ["R(age + time to slot)",percent(next,3),"From original installation"],
              ["Conditional survival",percent(cond,3),"Among seals still working at the current age"]],
        chart:{x:"Additional operating months",y:"Conditional survival probability",
               series:[{name:"Still running at current age",points}]},
        finding:"Divide survival at the booking age by survival at the current age. The median solves R(age + y) = 0.5 R(age); half the current survivors have more than " + median.toFixed(2) + " months remaining.",
        decision: "Report " + percent(1-cond,3) + " risk over the next " + v.ahead + " months; the booking decision also needs an acceptable risk or a cost model."
      };
    }
  });

  const campaignHistories = [
    {name:"Fast", weight:0.30, warning:2, fail:4},
    {name:"Medium", weight:0.50, warning:4, fail:7},
    {name:"Slow", weight:0.20, warning:7, fail:10}
  ];
  const caps = [null,3,5,7];
  const ruleName = (gap, cap) => {
    const visits = gap ? "check every " + gap + " wk" : "no checks";
    if (cap !== null) return visits + ", blanket at wk " + cap;
    return gap ? visits + ", change on warning" : "failure only";
  };

  // All events refer to one original seal. Every upgrade ends its checks.
  // On a shared date priority is failure, then blanket change, then inspection.
  function campaignPolicy(gap, cap, inspection, failure) {
    const paths = campaignHistories.map(h => {
      const visits = [];
      let outcome = "Finish contract";
      let job = 0;
      let failed = false;
      for (let week = 1; week < 8; week++) {
        if (h.fail === week) {
          outcome = "Breakdown, wk " + week; job = failure; failed = true; break;
        }
        if (cap === week) {
          outcome = "Blanket change, wk " + week; job = 240; break;
        }
        if (gap && week % gap === 0) {
          visits.push(week);
          if (week >= h.warning) {
            outcome = "Warning change, wk " + week; job = 240; break;
          }
        }
      }
      return {name:h.name, weight:h.weight, visits, outcome, failed, cost:visits.length*inspection + job};
    });
    return {
      gap, cap, paths,
      expected: paths.reduce((n,h) => n + h.weight * h.cost, 0),
      visits: paths.reduce((n,h) => n + h.weight * h.visits.length, 0),
      failure: paths.reduce((n,h) => n + h.weight * Number(h.failed), 0)
    };
  }

  globalThis.MIEActivities.push({
    week:9, id:"seal-inspection-calendar", title:"Combine shop visits with a replacement deadline", slide:12,
    case:"An eight-week campaign has fast (30%, warning/failure at weeks 2/4), medium (50%, 4/7) and slow seals (20%, 7/10). A $240 planned upgrade lasts through the contract; checks are perfect and response is immediate.",
    question:"Which visits still happen when a warning, blanket replacement or breakdown can end the original seal's history?",
    controls:[
      input("gap","Regular visit interval (0 = no visits)","weeks",0,7,1,3),
      choose("cap","Blanket replacement if the seal is still fitted",
             [["none","No blanket change"],["3","At week 3"],["5","At week 5"],["7","At week 7"]],"none"),
      input("check","Cost per completed check","$",0,90,1,12),
      input("breakdown","Breakdown charge","$",200,1400,20,800)
    ],
    compute(v) {
      const cap = v.cap === "none" ? null : Number(v.cap);
      const selected = campaignPolicy(v.gap,cap,v.check,v.breakdown);
      const grid = [];
      for (const deadline of caps)
        for (let gap = 0; gap <= 7; gap++) grid.push(campaignPolicy(gap,deadline,v.check,v.breakdown));
      const optimal = choices(grid, p => p.expected);
      const benchmark = optimal[0];
      const chartSeries = [{name:cap === null ? "No blanket change" : "Blanket at wk " + cap,
        points:grid.filter(p => p.cap === cap).map(p => [p.gap,p.expected])}];
      if (cap !== null) chartSeries.push({
        name:"No blanket change", points:grid.filter(p => p.cap === null).map(p => [p.gap,p.expected])
      });
      return {
        metrics:[metric("Selected expected bill",money(selected.expected)), metric("Expected shop checks",selected.visits.toFixed(2)),
                 metric("Breakdown before contract end",percent(selected.failure))],
        headers:["Seal history","Weeks checked","What ends this history?","Path bill","Weighted bill"],
        rows:selected.paths.map(h => [h.name + " (" + percent(h.weight,0) + ")",h.visits.join(", ") || "None",
                                      h.outcome,money(h.cost),money(h.weight*h.cost)]),
        chart:{x:"Visit interval (weeks; 0 = no visits)",y:"Expected bill per contract ($)",series:chartSeries},
        finding:"Add the three weighted bills. Checks stop upon an upgrade and no visit occurs at week 8. At a tied date, failure occurs first; a blanket change on that date needs no inspection fee. Charges include service losses.",
        decision:(sameCost(selected.expected,benchmark.expected) ? "The selected policy attains the tested minimum of " :
          "A lower-cost tested policy is " + ruleName(benchmark.gap,benchmark.cap) + " at ") + money(benchmark.expected) +
          " per contract. The search compares eight visit choices and four blanket rules."
      };
    }
  });

  globalThis.MIEActivities.push({
    week:9, id:"alarm-at-week-three", title:"Decide whether to act on one alert", slide:19,
    case:"The original seal is running at week three. Compare costs only through week five. Only a fast seal fails in this window; a planned upgrade costs $240 and a breakdown costs $800. Each seal gives one reading.",
    question:"Which readings justify an upgrade, and how much is this one reading worth before its price?",
    controls:[input("prior","Fast among running seals","%",0,100,1,30),
              input("sens","Alerts among fast seals","%",0,100,1,80),
              input("falseRate","Alerts among other seals","%",0,100,1,10),
              input("fee","Charge for one reading","$",0,180,1,0)],
    compute(v) {
      const prior = v.prior/100;
      const fastAlert = prior*v.sens/100;
      const otherAlert = (1-prior)*v.falseRate/100;
      const events = [
        {name:"Alert", fast:fastAlert, other:otherAlert},
        {name:"No alert", fast:prior-fastAlert, other:1-prior-otherAlert}
      ];
      let readingCost = 0;
      const rows = events.map(e => {
        const weight = e.fast + e.other;
        if (weight <= 1e-12) return [e.name,"0.0%","Unobserved","No decision","$0.00"];
        const risk = e.fast/weight;
        const wait = 800*risk;
        const contribution = weight*Math.min(240,wait);
        readingCost += contribution;
        const action = sameCost(wait,240) ? "Either action" : wait>240 ? "Upgrade" : "Wait";
        return [e.name,percent(weight),percent(risk),action,money(contribution)];
      });
      const noReading = Math.min(240,800*prior);
      const rawValue = Math.max(0,noReading-readingCost);
      const withFee = readingCost+v.fee;
      const advice = sameCost(withFee,noReading) ? "Both choices have the same expected cost." :
        withFee<noReading ? "Purchase the reading and apply the indicated action." : "Use the lower-cost decision without the reading.";
      return {
        metrics:[metric("Best bill without reading",money(noReading)),metric("With reading and fee",money(withFee)),
                 metric("Break-even reading fee",money(rawValue))],
        headers:["Reading","Probability","Risk given reading","Best action","Weighted job bill"],
        rows,
        finding:"Weigh the least expensive action separately in each observable branch, then add the reading charge once. Waiting and replacing tie at 30% failure risk. Unobserved branches carry zero cost and have no defined posterior.",
        decision:advice
      };
    }
  });

  globalThis.MIEActivities.push({
    week:9, id:"installed-wear-monitor", title:"Price continuous wear monitoring", slide:21,
    case:"Return to the eight-week contract. An effective onboard warning identifies a fast or medium seal in time for a $240 upgrade; a missed warning ends in an $800 breakdown. A false early warning upgrades a slow seal unnecessarily.",
    question:"How accurate and inexpensive must a fitted monitor be to beat the shop's three-week rule?",
    controls:[input("hardware","One-time installed monitor incl. downtime","$",0,200,1,45),
              input("timely","Timely warnings on fast or medium seals","%",0,100,1,100),
              input("falseRate","False early warning on slow seals","%",0,100,1,0),
              input("check","Charge for each shop visit","$",0,90,1,12)],
    compute(v) {
      const good = v.timely/100;
      const falseRate = v.falseRate/100;
      const planned = .8*good + .2*falseRate;
      const failures = .8*(1-good);
      const job = 240*planned + 800*failures;
      const shop = campaignPolicy(3,null,v.check,800);
      const sensor = v.hardware+job;
      const cap = shop.expected-job;
      const options = [["Three-week shop checks",shop.expected],["Installed monitor",sensor],
                       ["Blanket change at week 3",240],["Failure only",640]];
      const min = choices(options,o=>o[1]);
      return {
        metrics:[metric("Installed-monitor bill", money(sensor)),metric("Shop policy bill",money(shop.expected)),
                 metric("Monitor breakdown probability",percent(failures))],
        headers:["Policy over eight weeks","Observation / install","Expected job spend","Expected total"],
        rows:[["Three-week shop checks",money(shop.visits*v.check),money(192),money(shop.expected)],
              ["Installed monitor",money(v.hardware),money(job),money(sensor)],
              ["Blanket week-three change",money(0),money(240),money(240)],
              ["Failure only",money(0),money(640),money(640)]],
        chart:{x:"Monitor installation charge ($)",y:"Expected bill per contract ($)",series:[
          {name:"Installed monitor",points:[[0,job],[200,200+job]]},
          {name:"Three-week shop rule",points:[[0,shop.expected],[200,shop.expected]]}]},
        finding: (cap < 0 && !sameCost(cap,0) ? "Even a free installation costs " + money(-cap) + " more than the shop rule at this accuracy." :
          "The installed monitor can cost up to " + money(Math.max(0,cap)) + " to match the three-week shop rule.") +
          " Under the stated alarm rule, " + percent(planned) + " receive planned upgrades. Accuracy rates apply once per original seal over the whole campaign.",
        decision:"Choose " + min.map(o=>o[0]).join(" or ") + " among these four policies at " + money(min[0][1]) + " per contract."
      };
    }
  });
})();

/* OneNote companion experiments for the museum cooling-water case. */
(() => {
  'use strict';

  const activities = globalThis.MIEActivities;
  const number = (x, digits = 2) => x.toLocaleString('en-CA', {
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  });
  const cash = x => '$' + number(x, 0);
  const pct = (x, digits = 2) => number(100 * x, digits) + '%';
  const slider = (id, label, unit, min, max, step, value) =>
    ({id, label, unit, min, max, step, value});
  const metric = (label, value) => ({label, value});
  const option = (id, label, options, value) => ({
    id, label, value,
    options: options.map(([val, text]) => ({value: val, label: text})),
  });
  const trace = (name, points) => ({name, points});

  activities.push({
    week: 10, id: 'overflow-fault-tree', title: 'Which fault path could flood the tank?', slide: 8,
    case: 'The tank overflows if a demand occurs while the trip is unavailable. A working sensor, relay and valve are all required. For this extension split the lecture’s chain rate into 0.00016, 0.00008 and 0.00016 failures per in-service day. A separate shared supply may also be unavailable on demand. In this extension, check a 1.5% limit at the selected age; the next experiment applies the lecture’s cycle-average limit.',
    question: 'If the sensor were perfect, could Mina meet the specified 1.5% trip-unavailability limit at this age?',
    controls: [
      slider('age', 'Days since full proof and restoration', 'days', 0, 180, 1, 60),
      slider('shared', 'Independent shared-supply loss on demand', '%', 0, 5, 0.1, 0),
      option('improvement', 'Component improvement', [
        ['none','Current chain'],['sensor','Perfect sensor'],['relay','Perfect relay'],['valve','Perfect valve'],
      ], 'none'),
    ],
    compute(v) {
      const rates = [['Sensor', 'sensor', .00016], ['Relay', 'relay', .00008], ['Valve', 'valve', .00016]];
      const shared = v.shared / 100;
      const chainRate = rates.reduce((sum, [,id,rate]) => sum + (id === v.improvement ? 0 : rate), 0);
      const risk = age => 1 - (1 - shared) * Math.exp(-chainRate * age);
      const q = risk(v.age);
      const rows = rates.map(([name,id,rate]) => [
        name, id === v.improvement ? '0' : number(rate,5), pct(-Math.expm1(-(id === v.improvement ? 0 : rate) * v.age),3),
      ]);
      rows.push(['Independent common supply', 'On-demand state', pct(shared,3)]);
      return {
        metrics: [metric('Trip unavailable at this age', pct(q,3)), metric('At-age readiness target', '≤ 1.5%')],
        headers: ['OR input to trip failure', 'Failure rate per day', 'Input unavailable at selected age'], rows,
        chart: {x:'Age after restoration (days)',y:'Trip unavailability (%)',series:[
          trace('Current settings',Array.from({length:37},(_,i)=>[i*5,100*risk(i*5)])),
          trace('At-age limit',[[0,1.5],[180,1.5]]),
        ]},
        finding: 'At this selected age, trip success requires the shared supply and all three independent component functions. The top event also requires a high-level demand. A random demand over a whole test cycle samples a different average.',
        decision: q <= .015 + 1e-12 ? 'The selected configuration meets the at-age target.' : 'The selected configuration exceeds the at-age target. Try a shorter interval or a different component improvement.',
      };
    },
  });

  const proofGrid = [15,30,60,90,120];
  function proofLoss(t, rate, testDays) {
    const h = t-testDays;
    const z = rate*h;
    // E[1-exp(-rate*u)] for a uniformly sampled operating age u in [0,h].
    const latent = z === 0 ? 0 : 1 + Math.expm1(-z)/z;
    return testDays/t + h/t * latent;
  }
  activities.push({
    week:10, id:'proof-interval-cost', title:'Which proof-test dates can Mina sign?', slide:17,
    case:'Compare 15-, 30-, 60-, 90- and 120-day cycles. Each proof costs $110 and restores the full chain. The museum expects 0.4 independent demands per year and $100,000 loss on an unprotected demand. The chain is unavailable during its test.',
    question:'Will the schedule with the lowest annual bill also meet the readiness requirement?',
    controls:[
      slider('rate','Dangerous failures per 10,000 service days','',0,15,.5,4),
      slider('hours','Full-chain proof duration','h',0,24,.5,3),
      slider('limit','Maximum average unavailability','%',0,5,.1,1.5),
    ],
    compute(v) {
      const results = proofGrid.map(t => {
        const q=proofLoss(t,v.rate/10000,v.hours/24), test=365*110/t, loss=.4*100000*q;
        return {t,q,test,loss,total:test+loss, feasible:q<=v.limit/100+1e-12};
      });
      const rank=(a,b)=>a.total-b.total;
      const best=results.filter(r=>r.feasible).sort(rank)[0], lowest=results.slice().sort(rank)[0];
      return {
        metrics:[metric('Lowest feasible cost',best ? cash(best.total)+'/yr' : 'No feasible interval'),
          metric('Unconstrained choice',lowest.t+' days')],
        headers:['Cycle','Average unavailable','Annual test cost','Annual expected loss','Total / year','Feasible?'],
        rows:results.map(r=>[r.t+' days',pct(r.q,3),cash(r.test),cash(r.loss),cash(r.total),r.feasible?'Yes':'No']),
        chart:{x:'Proof-test interval (days)',y:'Expected annual cost ($)',series:[
          trace('Test + event loss',results.map(r=>[r.t,r.total])),trace('Tests only',results.map(r=>[r.t,r.test]))]},
        finding:'For T calendar days and h operating days, average the growing latent failure probability over h and count the entire proof as unavailable. Frequent tests reduce latent exposure while increasing blocked time and inspection charges.',
        decision:best ? 'Select '+best.t+' days among the feasible intervals. Its average unavailability is '+pct(best.q,3)+'.' : 'No candidate meets the chosen constraint. Revisit the test duration, failure rate or candidate dates.',
      };
    },
  });

  function windowChances(interval, window, sensitivity) {
    const whole=Math.floor(window/interval), extra=window/interval-whole;
    const miss1=(1-sensitivity)**whole, miss2=(1-sensitivity)**(whole+1);
    return {whole,extra,miss:(1-extra)*miss1+extra*miss2,miss1,miss2};
  }
  activities.push({
    week:11,id:'inspection-opportunities',title:'How many checks fit the warning window?',slide:12,
    case:'The pump remains functional after a bearing signature becomes detectable. Defect onset has uniform phase on a periodic route. Each eligible inspection detects independently with the selected sensitivity. The crew needs time after an alarm to respond.',
    question:'Can a route miss a defect even when more than one inspection fits inside the actionable window?',
    controls:[
      slider('pf','Detectable-to-functional interval','days',1,12,1,6),
      slider('lead','Crew response time','days',0,12,1,1),
      slider('route','Interval between route visits','days',1,12,1,4),
      slider('sens','Sensitivity at an eligible visit','%',0,100,5,80),
    ],
    compute(v) {
      const window=Math.max(0,v.pf-v.lead), s=v.sens/100;
      const c=windowChances(v.route,window,s);
      const rows=[[c.whole,1-c.extra,c.miss1],[c.whole+1,c.extra,c.miss2]]
        .filter(([,share])=>share>1e-12)
        .map(([count,share,miss])=>[count,pct(share,1),pct(miss,1),pct(share*miss,1)]);
      return {
        metrics:[metric('Usable warning window',window+' days'),metric('Timely capture',pct(1-c.miss,1)),metric('Missed window',pct(c.miss,1))],
        headers:['Eligible checks','Share of onset phases','Miss all checks on this phase','Contribution to miss risk'],rows,
        chart:{x:'Route interval (days)',y:'Probability of timely capture (%)',series:[
          trace('Selected sensitivity',Array.from({length:12},(_,i)=>[i+1,100*(1-windowChances(i+1,window,s).miss)])),
          trace('Perfect inspection',Array.from({length:12},(_,i)=>[i+1,100*(1-windowChances(i+1,window,1).miss)]))]},
        finding:'The usable interval is max(0, P–F interval − response time). Weight the all-miss probability for each possible number of visits by its share of onset phases.',
        decision:window===0 ? 'Increase the available response margin. Under these assumptions a periodic route has zero probability of an actionable warning.' : 'With a '+v.route+'-day route, expect '+pct(c.miss,1)+' of defect episodes to reach the unplanned branch.',
      };
    },
  });

  activities.push({
    week:11,id:'inspection-route-budget',title:'Which route can the crew fund?',slide:16,
    case:'Over 120 required days expect four isolated defects. Five days are available to detect each one. A timely job costs $250 and loses 2 h. A breakdown costs $2,250 and loses 8 h. Compare inspection intervals of 2, 4, 6 and 8 days.',
    question:'When access requires an outage for each check, does the lowest-cost feasible route change?',
    controls:[
      slider('cost','Direct cost per route check','$',0,200,5,60),
      slider('minutes','Lost service per route check','min',0,30,1,0),
      slider('sens','Independent sensitivity per check','%',0,100,5,80),
      slider('cap','Maximum expected lost service per campaign','h',5,50,.5,13),
    ],
    compute(v) {
      const options=[2,4,6,8].map(t=>{
        const checks=120/t,m=windowChances(t,5,v.sens/100).miss;
        const h=checks*v.minutes/60+4*(2+6*m), cost=checks*v.cost+4*(250+2000*m);
        return {t,checks,m,h,cost,ok:h<=v.cap+1e-12};
      });
      const best=options.filter(r=>r.ok).sort((a,b)=>a.cost-b.cost||a.h-b.h)[0];
      return {
        metrics:[metric('Minimum feasible bill',best ? cash(best.cost) : 'No feasible route'),
          metric('Expected service loss',best ? number(best.h)+' h' : 'Above ceiling')],
        headers:['Route','Checks','Miss risk','Total / 120 days','Lost h','Feasible?'],
        rows:options.map(r=>[r.t+' days',r.checks,pct(r.m,1),cash(r.cost),number(r.h),r.ok?'Yes':'No']),
        chart:{x:'Route interval (days)',y:'Lost service over 120 days (h)',series:[
          trace('Checks and jobs',options.map(r=>[r.t,r.h])), trace('Service ceiling',[[2,v.cap],[8,v.cap]])]},
        finding:'A missed window substitutes an unplanned job for a planned job. Include the inspection outage for every visit. Direct job charges and the service-hour constraint are counted separately.',
        decision:best ? 'Fund the '+best.t+'-day route among the candidates. Its expected availability is '+pct(1-best.h/2880,3)+'.' : 'No listed route satisfies the service ceiling. A change in access or detection capability is needed.',
      };
    },
  });


  activities.push({
    week:12,id:'alarm-field-meaning',title:'How many sensor alarms are real?',slide:9,
    case:'Noor’s original pilot verified 45 true alerts among 50 defective episodes and 76 false alerts among 950 healthy episodes. Apply those conditional rates, or alternatives, to 10,000 independent episodes under a new fleet prevalence.',
    question:'As defects become rarer, will the share of true alarms approach the test sensitivity?',
    controls:[
      slider('prevalence','Episodes with a verified defect','%',0,100,1,5),
      slider('sensitivity','Sensitivity','%',0,100,1,90),
      slider('fpr','False-positive rate among healthy episodes','%',0,100,1,8),
    ],
    compute(v) {
      const s=v.sensitivity/100, f=v.fpr/100, d=100*v.prevalence;
      const tp=d*s,fn=d*(1-s),fp=(10000-d)*f,tn=(10000-d)*(1-f);
      const ppv=(pre)=>{const a=pre*s+(1-pre)*f;return a>0 ? pre*s/a : null;};
      const p=ppv(v.prevalence/100);
      const curve=Array.from({length:101},(_,i)=>[i,ppv(i/100)]).filter(([,val])=>val!==null)
        .map(([i,val])=>[i,100*val]);
      return {
        metrics:[metric('Confirmed share of alerts',p===null?'No alerts':pct(p,1)),metric('False calls',number(fp,0)),metric('Missed defects',number(fn,0))],
        headers:['Reference state','Expected alarms','Expected quiet episodes','Total'],
        rows:[['Defect present',number(tp,0),number(fn,0),number(d,0)],['Defect absent',number(fp,0),number(tn,0),number(10000-d,0)],
          ['All episodes',number(tp+fp,0),number(tn+fn,0),'10,000']],
        ...(curve.length>1?{chart:{x:'Fleet defect prevalence (%)',y:'True share of alerts (%)',series:[trace('P(defect | alarm)',curve)]}}:{}),
        finding:'Use the alarm column as the denominator for the chance an alert is genuine. Prevalence transfer assumes the two conditional error rates still hold on the new fleet.',
        decision:tp+fp>0?'If Noor confirms every alert, plan approximately '+number(tp+fp,0)+' checks per 10,000 episodes.':'No alerts would be issued under these settings. Evaluate the missed defects independently.',
      };
    },
  });

  activities.push({
    week:12,id:'forecast-calibration',title:'Can the forecast bin support the booking?',slide:10,
    case:'A separate follow-up fleet measures untreated failure within 20 h. The 5%, 20% and 50% forecast groups contained 200, 100 and 40 comparable episodes with 10, 35 and 19 failures. Immediate service is $420; a booked job is $260 and a failure before booking costs $1,060.',
    question:'Would checking the observed failure frequency change the action in a bin near the break-even risk?',
    controls:[
      option('bin','Raw 20-hour risk group',[['5','5% score'],['20','20% score'],['50','50% score']],'20'),
      slider('cap','Maximum permitted wait risk','%',0,100,1,25),
    ],
    compute(v) {
      const values={'5':[200,10],'20':[100,35],'50':[40,19]};
      const [count,failed]=values[v.bin], p=failed/count,raw=Number(v.bin)/100;
      const bill=r=>260+800*r;
      function action(r) {
        if(r>v.cap/100+1e-12)return 'Act now (risk limit)';
        if(bill(r)>420+1e-8)return 'Act now (lower cost)';
        if(Math.abs(bill(r)-420)<1e-8)return 'Equal expected cost';
        return 'Keep booking';
      }
      return {
        metrics:[metric('Forecast group',pct(raw,0)),metric('Observed share',pct(p,1)),metric('Cost break-even risk','20%')],
        headers:['Basis','20-hour risk','Expected wait bill','Action'],
        rows:[['Raw score',pct(raw,1),cash(bill(raw)),action(raw)],['Held-out frequency',pct(p,1),cash(bill(p)),action(p)]],
        chart:{x:'Forecast probability (%)',y:'Observed frequency (%)',series:[
          trace('Perfect calibration',[[0,0],[50,50]]),trace('Held-out groups',[[5,5],[20,35],[50,47.5]])]},
        finding:failed+' of '+count+' held-out episodes failed by 20 h. Use the frequency as a cohort check. Sample uncertainty and changes in duty also matter.',
        decision:'From the held-out group estimate: '+action(p)+'. Validate any recalibration on independent episodes before deployment.',
      };
    },
  });

  activities.push({
    week:12,id:'rul-booking',title:'How much risk lies before the service slot?',slide:16,
    case:'Noor has ten equally likely residual-life scenarios in hours: 8, 12, 16, 18, 22, 24, 26, 30, 36 and 48. Immediate service costs $420, a successful future booking costs $260, and a failure costs $1,060. Count failure at the deadline as too late.',
    question:'How far can the crew move its booking under both a cost rule and a limit on wait risk?',
    controls:[
      slider('hours','Time until the crew can begin','h',0,50,1,20),
      slider('lag','Additional time needed to stop safely','h',0,12,1,0),
      slider('cap','Maximum tolerated failure probability','%',0,100,1,10),
    ],
    compute(v) {
      const draws=[8,12,16,18,22,24,26,30,36,48];
      const h=v.hours+v.lag, failed=draws.filter(y=>y<=h).length, p=failed/draws.length;
      const wait=260+800*p, ok=p<=v.cap/100+1e-12;
      const curve=[[0,0]];
      draws.forEach((y,i)=>{curve.push([y,10*i],[y,10*(i+1)]);});curve.push([62,100]);
      const last=Array.from({length:51},(_,i)=>i).filter(t=>{
        const r=draws.filter(y=>y<=t+v.lag).length/draws.length;
        return r<=Math.min(v.cap/100,.20)+1e-12;
      }).pop();
      return {
        metrics:[metric('Decision horizon',h+' h'),metric('Failure by horizon',pct(p,0)),
          metric('Latest affordable, feasible booking',last===undefined?'No offered slot':last+' h')],
        headers:['Action','Probability of missing slot','Expected bill','Risk constraint'],
        rows:[['Immediate stop and service','0%',cash(420),'Meets'],['Use chosen booking',pct(p,0),cash(wait),ok?'Meets':'Exceeds']],
        chart:{x:'Hours until protection is required',y:'Cumulative failure probability (%)',series:[
          trace('Conditional RUL distribution',curve),trace('Risk ceiling',[[0,v.cap],[62,v.cap]])]},
        finding:failed+' of 10 forecast scenarios fail by '+h+' h. Waiting costs $260 + $800 × '+number(p,2)+'. The reported latest booking uses whole hours and permits a cost tie.',
        decision:!ok?'Stop the unit now. The selected wait exceeds the risk ceiling.':wait>420?'Stop the unit now. Immediate service is cheaper than the selected booking.':wait===420?'The choices tie on expected cost and the booking meets the risk ceiling.':'Keep the selected booking and update the distribution when another validated reading arrives.',
      };
    },
  });

  activities.push({
    week:12,id:'sensor-investment',title:'Will the sensor repay the first-year cost?',slide:17,
    case:'The installed sensor converts some $1,060 breakdown jobs to $260 booked jobs. Purchase and fitting labour cost $900. Installation loses required time valued at $80/h. Data and calibration cost $240 a year. Each extra confirmation costs $30.',
    question:'Can the first year lose money even when the installed sensor improves maintenance timing?',
    controls:[
      slider('jobs','Expected conversions per year','jobs',0,6,.25,2),
      slider('installHours','Installation downtime','h',0,12,.5,2),
      slider('confirm','Extra confirmation visits per year','visits',0,15,1,4),
      slider('years','Evaluation horizon','years',1,5,1,1),
    ],
    compute(v) {
      const install=900+80*v.installHours, annual=240+30*v.confirm;
      const spend=install+v.years*annual, benefit=800*v.jobs*v.years, net=benefit-spend;
      const needed=spend/(800*v.years);
      return {
        metrics:[metric('Upfront fitted cost',cash(install)),metric('Net savings over horizon',cash(net)),metric('Break-even conversions / year',number(needed,3))],
        headers:['Item','Basis','Over selected horizon'],
        rows:[['Purchase, fitting and downtime','Once at installation',cash(install)],['Data and calibration','$240 per year',cash(240*v.years)],
          ['False-call confirmations','$30 per visit',cash(30*v.confirm*v.years)],['Avoided job premium','$800 per conversion',cash(benefit)]],
        chart:{x:'Expected converted jobs per year',y:'Net programme savings over horizon ($)',series:[
          trace('Savings after all costs',[[0,-spend],[6,4800*v.years-spend]]),trace('Break-even',[[0,0],[6,0]])]},
        finding:'Assume comparable duty, steady annual forecasts, no residual value and zero discounting over the selected teaching horizon. A converted job earns only the difference between a breakdown and a planned job.',
        decision:net>=0?'The programme covers its cost at the selected number of conversions. Verify the forecast against matched field exposure.':'The programme falls short by '+cash(-net)+' over this horizon. More conversions or lower monitoring cost would be needed.',
      };
    },
  });


  activities.push({
    week:13,id:'exhibition-mission',title:'Can the museum support the seven-day mission?',slide:10,
    case:'Of 20 submitted pumps, 18 passed release. The seven-day study follows all 18 accepted pumps to first failure. One pump can carry full flow. Compare a single pump and two parallel pumps behind a common cabinet; use conditional independence and successful transfer.',
    question:'Can adding a second pump make the mission feasible for every possible cabinet reliability?',
    controls:[
      slider('finished','Accepted pumps finishing the seven-day trial','of 18',0,18,1,15),
      slider('cabinet','Cabinet seven-day survival','%',0,100,1,97),
      slider('shock','Additional independent shock disabling both pumps','%',0,25,1,0),
      slider('target','Required seven-day mission reliability','%',0,100,1,90),
    ],
    compute(v) {
      const r=v.finished/18, cabinet=v.cabinet/100, shared=cabinet*(1-v.shock/100), target=v.target/100;
      const one=shared*r, two=shared*(1-(1-r)**2);
      return {
        metrics:[metric('Release yield',pct(18/20,1)),metric('Survival among accepted pumps',pct(r,2)),metric('Parallel configuration',pct(two,2))],
        headers:['Configuration','Pump path given shared support','Mission survival','Meets target?'],
        rows:[['One pump',pct(r,2),pct(one,2),one+1e-12>=target?'Yes':'No'],
          ['Two parallel pumps',pct(1-(1-r)**2,2),pct(two,2),two+1e-12>=target?'Yes':'No'],
          ['Perfect pump paths','100%',pct(shared,2),shared+1e-12>=target?'Upper bound allows it':'Impossible under shared support']],
        chart:{x:'Cabinet mission reliability (%)',y:'System mission reliability (%)',series:[
          trace('Single pump',[[0,0],[100,100*(1-v.shock/100)*r]]),
          trace('Parallel pumps',[[0,0],[100,100*(1-v.shock/100)*(1-(1-r)**2)]]),
          trace('Mission requirement',[[0,v.target],[100,v.target]])]},
        finding:'Release yield and mission survival have different denominators. The shared shock is an extra failure cause outside the measured pump trials. Its success probability multiplies cabinet survival before credit for either pump path.',
        decision:one+1e-12>=target?'One pump clears the target on this point estimate. Compare cost and uncertainty before committing.':two+1e-12>=target?'Use the two-pump configuration on the point estimate. Confirm dependence and transfer evidence before promising the mission.':'Neither tested configuration meets the target on these assumptions. Revisit shared failures and the hardware or duty.',
      };
    },
  });

  activities.push({
    week:13,id:'campaign-policy',title:'Defend the four-month maintenance budget',slide:14,
    case:'For the 120-day campaign one pump is required continuously. Each online check costs $60. Each planned swap costs $250 and loses 2 h; each breakdown costs $2,250 and loses 8 h. Fixed-age replay forecasts 4 planned jobs and 1.2 breakdowns; route replay gives 30 checks, 3.4 planned jobs and 0.6 breakdowns. The sensor gives four checks and four expected jobs, split between planned swaps and breakdowns.',
    question:'At what sensor price or downtime limit does the preferred campaign policy change?',
    controls:[
      slider('price','First-campaign sensor purchase and fitting','$',0,3500,50,700),
      slider('install','Lost service from installation','h',0,12,.5,2),
      slider('failures','Sensor-policy breakdowns among four expected jobs','jobs',0,4,.1,.3),
      slider('cap','Maximum expected downtime in 120 days','h',5,30,.1,13),
    ],
    compute(v) {
      function price(name,checks,planned,failed,extraCost=0,extraHours=0){
        const cost=60*checks+250*planned+2250*failed+extraCost, hours=2*planned+8*failed+extraHours;
        return {name,cost,hours,avail:1-hours/2880,ok:hours<=v.cap+1e-12};
      }
      const fixed=price('Fixed age',0,4,1.2),route=price('Technician route',30,3.4,.6);
      const sensor=price('Sensor',4,4-v.failures,v.failures,v.price,v.install);
      const options=[fixed,route,sensor];
      const feasible=options.filter(o=>o.ok).sort((a,b)=>a.cost-b.cost||a.hours-b.hours);
      const best=feasible[0],next=feasible[1];
      const quote=route.cost-(sensor.cost-v.price),tie=next&&Math.abs(next.cost-best.cost)<1e-8;
      return {
        metrics:[metric('Least-cost feasible policy',best?best.name:'None'),metric('Feasible minimum expected bill',best?cash(best.cost):'—'),
          metric('Cost-tie sensor quote vs route',cash(quote))],
        headers:['Policy','Expected campaign cost','Lost hours','Availability','Within ceiling?'],
        rows:options.map(o=>[o.name,cash(o.cost),number(o.hours,1),pct(o.avail,3),o.ok?'Yes':'No']),
        chart:{x:'First-campaign sensor quote ($)',y:'120-day expected cost ($)',series:[
          trace('Sensor',[[0,sensor.cost-v.price],[3500,sensor.cost-v.price+3500]]),
          trace('Technician route',[[0,route.cost],[3500,route.cost]]),trace('Fixed age',[[0,fixed.cost],[3500,fixed.cost]])]},
        finding:'The sensor policy uses four confirmation checks and four expected jobs. Increased breakdowns substitute for planned jobs. The quote intersection compares cash; the downtime ceiling is applied separately.',
        decision:!best?'No candidate satisfies the service limit. Improve the intervention or revisit the operating plan.':tie?'Two feasible candidates tie on expected cost. '+best.name+' has no more downtime than the other tied option.':'Recommend '+best.name+' for this campaign under the selected service constraint.',
      };
    },
  });

  activities.push({
    week:13,id:'renew-the-pump',title:'Renew the pump now or keep it one more year?',slide:17,
    case:'The existing pump would sell for $8,000 today. Finance estimates next year’s resale and operating expense. A new pump costs $18,000, runs for four years, incurs $2,300 at each year end, and has $4,000 residual value. Assume equivalent service and stable repeatable challengers.',
    question:'How much could the existing pump’s running expense fall before keeping it becomes preferable?',
    controls:[
      slider('rate','Effective annual discount rate','%',0,20,.5,8),
      slider('operating','Existing pump running cost for next year','$',1500,6000,50,3500),
      slider('salvage','Defender market value after one more year','$',3000,8000,100,5000),
    ],
    compute(v) {
      const r=v.rate/100;
      const ap=r===0?.25:r/(-Math.expm1(-4*Math.log1p(r)));
      const af=ap-r;
      const annual=18000*ap-4000*af+2300;
      const marginal=8000*(1+r)-v.salvage+v.operating, difference=marginal-annual;
      const threshold=annual-8000*(1+r)+v.salvage;
      return {
        metrics:[metric('Keep one more year',cash(marginal)+'/yr'),metric('Challenger annual equivalent',cash(annual)+'/yr'),
          metric('Defender operating break-even',cash(threshold)+'/yr')],
        headers:['Alternative','Value of capital / year','Operating cash / year','Annual equivalent'],
        rows:[['Defender for next year',cash(8000*(1+r)-v.salvage),cash(v.operating),cash(marginal)],
          ['Repeated four-year challenger',cash(18000*ap-4000*af),cash(2300),cash(annual)]],
        chart:{x:'Defender operating expense for next year ($)',y:'Annual equivalent ($/year)',series:[
          trace('Keep one year',[[1500,8000*(1+r)-v.salvage+1500],[6000,8000*(1+r)-v.salvage+6000]]),
          trace('Challenger',[[1500,annual],[6000,annual]])]},
        finding:'The defender’s $8,000 current market value is a foregone sale. Its next-year resale is a credit. Annualize the challenger over four years; at zero interest its annual capital recovery is ($18,000 − $4,000)/4.',
        decision:Math.abs(difference)<1e-7?'Both alternatives tie on annual equivalent cost.':difference>0?'Replace now. The challenger saves approximately '+cash(difference)+' per year under the repeating-opportunity assumption.':'Keep the defender for one year. Its marginal cost is about '+cash(-difference)+' below the challenger annual equivalent.',
      };
    },
  });
})();


(()=> {
  const weeks = ['', '', '', '03_System_Reliability', '04_Failure_Data', '05_Design_and_Manufacture',
    '06_Maintenance_and_Availability','07_Capital_Replacement','08_Age_Replacement',
    '09_Condition_Based_Replacement','10_Protective_Systems','11_Inspection_Intervals',
    '12_AI_and_RUL','13_Integrated_Case'];
  const chosenWeek = Number(new URLSearchParams(location.search).get('week'));
  const week = weeks[chosenWeek] ? chosenWeek : 3;
  const labs = globalThis.MIEActivities.filter(a=>a.week===week);
  const $=id=>document.getElementById(id);
  const item=(tag,txt='',cls='')=>{const e=document.createElement(tag);if(txt!=='')e.textContent=txt;if(cls)e.className=cls;return e};
  const defaults=a=>Object.fromEntries(a.controls.map(c=>[c.id,c.value]));
  function chart(out) {
    const host=$('chart');host.replaceChildren();
    if(!out||!out.series?.length){host.hidden=true;return}host.hidden=false;
    const ns='http://www.w3.org/2000/svg';
    const compact=matchMedia('(max-width:760px)').matches;
    const width=compact?420:660,left=compact?68:78,right=width-27, tick=compact?15:12;
    const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 35 '+width+' 225');
    svg.setAttribute('role','img');svg.setAttribute('aria-label',[out.y,'by',out.x,...out.series.map(s=>s.name)].join(' '));
    function shape(tag,attrs,txt){const el=document.createElementNS(ns,tag);for(const [key,value] of Object.entries(attrs))el.setAttribute(key,String(value));if(txt!==undefined)el.textContent=txt;svg.append(el);return el}
    const series=out.series.map(s=>({...s,points:s.points.filter(p=>p.every(Number.isFinite))})).filter(s=>s.points.length);
    if(!series.length){host.hidden=true;return}
    const coords=series.flatMap(s=>s.points);
    const domain=i=>{let lo=Math.min(...coords.map(p=>p[i])),hi=Math.max(...coords.map(p=>p[i]));if(lo===hi){const pad=Math.abs(lo)*0.1||1;lo-=pad;hi+=pad}return [lo,hi]};
    const [xmin,xmax]=out.xDomain||domain(0),[ymin,ymax]=out.yDomain||domain(1);
    const px=x=>left+(right-left)*(x-xmin)/(xmax-xmin),py=y=>228-181*(y-ymin)/(ymax-ymin);
    const number=(n,span)=>{if(Math.abs(n)<Math.abs(span)*1e-10)n=0;if(Math.abs(n)>=1e6||n!==0&&Math.abs(n)<.001)return n.toExponential(1);return Number(n.toPrecision(4)).toLocaleString('en-CA',{maximumFractionDigits:6})};
    const lab=(x,y,s,anchor='middle',size=tick)=>shape('text',{x,y,'font-size':size,'text-anchor':anchor,fill:'#334e64'},s);
    const stroke=(x1,y1,x2,y2,col='#d6e1e9')=>shape('line',{x1,y1,x2,y2,stroke:col,'stroke-width':1});
    const ylabel=item('div',out.y,'axis-caption');
    for(let j=0;j<=4;j++){const v=ymin+(ymax-ymin)*j/4;stroke(left,py(v),right,py(v));lab(left-8,py(v)+4,number(v,ymax-ymin),'end');}
    const xticks=compact?3:4;for(let j=0;j<=xticks;j++){const v=xmin+(xmax-xmin)*j/xticks;stroke(px(v),47,px(v),228);lab(px(v),251,number(v,xmax-xmin),j===0?'start':j===xticks?'end':'middle');}
    stroke(left,47,left,228,'#748a9e');stroke(left,228,right,228,'#748a9e');const xlabel=item('div',out.x,'axis-caption xaxis');
    const colors=['#2050a0','#00766b','#994b22','#73518c','#445768'];const dashes=['','7 4','3 3','9 3 2 3','2 5'];
    const legend=item('div','','legend');
    series.forEach((s,i)=>{const color=colors[i%colors.length];const dash=dashes[i%dashes.length];
      if(s.marker==='plus'){
        for(const [x,y] of s.points){const u=px(x),v=py(y);
          shape('path',{d:'M '+(u-4)+' '+v+' h 8 M '+u+' '+(v-5)+' v 10',stroke:color,'stroke-width':2.6,fill:'none'});
        }
      }else shape('polyline',{points:s.points.map(([x,y])=>px(x)+','+py(y)).join(' '),fill:'none',stroke:color,'stroke-width':2.5,'stroke-dasharray':dash});
      if(!s.marker&&s.dots!==false&&s.points.length<=15)s.points.forEach(([x,y])=>shape('circle',{cx:px(x),cy:py(y),r:3,fill:color}));
      const key=item('span'),sw=item('i');if(s.marker==='plus'){sw.textContent='+';sw.style.cssText='font:bold 19px/1 sans-serif;color:'+color}else sw.style.borderTop='3px '+(i%2?'dashed ':'solid ')+color;key.append(sw,document.createTextNode(s.name));legend.append(key);
    });host.append(ylabel,svg,xlabel,legend);
  }
  function output(a,v) {
    const out=a.compute(v);$('metrics').replaceChildren();
    for(const m of out.metrics){const e=item('div','','metric');e.append(item('strong',m.value),item('span',m.label));$('metrics').append(e)}
    chart(out.chart);const t=$('dataTable');t.replaceChildren();const header=t.createTHead().insertRow();
    for(const label of out.headers){const th=item('th',label);th.scope='col';header.append(th)}
    const tbody=t.createTBody();for(const row of out.rows){const tr=tbody.insertRow();for(let j=0;j<row.length;j++){const cell=item(j?'td':'th',row[j]);if(!j)cell.scope='row';tr.append(cell)}}
    $('finding').textContent=out.finding;$('decision').hidden=!out.decision;$('decision').textContent=out.decision||'';
  }

  for(const a of labs)$('activity-picker').add(new Option(a.title,a.id));
  const sessions = new Map(labs.map(a=>[a.id,{values:defaults(a)}]));
  let active;
  function refresh(){
    const invalid=[...$('controls').querySelectorAll('input[type=number]')].find(e=>e.value===''||!e.validity.valid);
    $('error').textContent=invalid?'Enter a value within the range and step for '+invalid.dataset.label+'.':'';
    $('results').hidden=Boolean(invalid);
    if(!invalid)output(active,sessions.get(active.id).values);
  }
  function show(){
    active=labs.find(a=>'#lab-'+a.id===location.hash)||labs[0];
    const a=active,state=sessions.get(a.id);
    $('activity-picker').value=a.id;
    $('activity-title').textContent=a.title;
    $('activity-context').textContent=a.question;
    $('activity-slide').href='../Slides/'+weeks[week]+'.pdf#page='+a.slide;
    $('activity-slide').textContent='PDF slide '+a.slide+' ↗';
    document.title=a.title+' · MIE1721H';
    $('controls').replaceChildren();
    for(const c of a.controls){const row=item('div','','control-row'),id='input-'+c.id;
      const caption=c.label+(c.unit?' ('+c.unit+')':'');const label=item('label',caption);label.htmlFor=id;row.append(label);
      if(c.options){const sel=item('select','','control');sel.id=id;c.options.forEach(o=>sel.add(new Option(o.label,o.value)));sel.value=state.values[c.id];sel.onchange=()=>{state.values[c.id]=sel.value;refresh()};row.append(sel)}
      else{const group=item('div','','numberline');const input=item('input'),slider=item('input');input.type='number';slider.type='range';input.id=id;input.dataset.label=c.label;
        slider.setAttribute('aria-label',caption+' slider');for(const el of [input,slider]){el.min=c.min;el.max=c.max;el.step=c.step??1;el.value=state.values[c.id];}
        input.title='Range '+c.min+' to '+c.max+', step '+(c.step??1);input.oninput=()=>{if(input.value!==''&&input.validity.valid){state.values[c.id]=input.valueAsNumber;slider.value=input.value}refresh()};
        slider.oninput=()=>{input.value=slider.value;state.values[c.id]=Number(slider.value);refresh()};group.append(input,slider);row.append(group)}
      $('controls').append(row);

    }
    refresh();
  }
  $('activity-picker').onchange=e=>location.hash='lab-'+e.target.value;
  $('reset').onclick=()=>{sessions.get(active.id).values=defaults(active);show();};
  addEventListener('hashchange',show);
  matchMedia('(max-width:760px)').addEventListener('change',refresh);
  show();
})();

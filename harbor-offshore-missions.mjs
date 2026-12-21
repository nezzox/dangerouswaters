import {boatById} from './catalog.mjs?v=0.18.132';
import {QUAY,serviceApproach,serviceOnlyQuayAt} from './harbor.mjs?v=0.18.132';
import {clearWater,geoToWorld,inWorld} from './world.mjs?v=0.18.132';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const point=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&inWorld(p.x,p.y);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const pose=p=>({x:p.x,y:p.y,heading:p.heading});
const offset=(p,h,d)=>({x:p.x+Math.cos(h)*d,y:p.y+Math.sin(h)*d});
const marker=(p,label,labelSv)=>({x:p.x,y:p.y,label,labelSv});
const action=(id,label,labelSv)=>({id,label,labelSv});
const dutch=()=>marker(serviceApproach(QUAY),'Dutch Harbor','Dutch Harbor');
const idle=s=>!s.paused&&!s.deckJob&&!s.incident&&!s.tow&&!s.overboard&&!s.moored;
const stopped=(s,speed=1)=>idle(s)&&Number.isFinite(s.speed)&&Math.abs(s.speed)<=speed;
const catchOnboard=s=>Math.max(0,Number(s.cargo)||0)+Math.max(0,Number(s.salmon)||0);
const validTime=n=>Number.isFinite(n)&&n>=0;
const seedOf=o=>Number(o?.seed??o?.cycle)>>>0;
const approachAnnulus=5500;
const blackBoxScanRadius=250;
const liftRange=95;
const liftTime=28;

function rngFor(salt,seed){
 let n=(seed^salt)>>>0;
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
}
function memo(build){
 const cache=new Map();
 return seed=>{
  if(!cache.has(seed)){if(cache.size>=64)cache.delete(cache.keys().next().value);cache.set(seed,build(seed));}
  return cache.get(seed);
 };
}
// Four surveyed open-water regions, away from service docks and shore geometry.
const waters=[[-166.62,54.205],[-166.88,54.21],[-166.25,54.31],[-166.72,54.33]].map(([x,y])=>geoToWorld(x,y));
const safe=(p,r)=>point(p)&&clearWater(p.x,p.y,r);
function centerFor(rng,min,max,clearance){
 const base=waters[Math.floor(rng()*waters.length)];
 for(let i=0;i<32;i++){
  const p=offset(base,rng()*Math.PI*2,min+rng()*(max-min));
  if(safe(p,clearance))return p;
 }
 return base;
}

const auctionSiteFor=memo(seed=>{
 const rng=rngFor(0xa0c7f10,seed),center=centerFor(rng,0,1200,600),heading=rng()*Math.PI*2;
 const approach=offset(center,heading+Math.PI/2,80);
 return {...center,heading,length:190,beam:32,approach:{...approach,heading},label:'M/V Highwater Exchange',labelSv:'M/V Highwater Exchange'};
});
/** Visual marker and fixed world berth for this auction, before and after acceptance. */
export function auctionSite(offer){const site=auctionSiteFor(seedOf(offer));return {...site,approach:{...site.approach}};}
const bidTerms=[
 ['steady','Standard premium','Standardpremie',1.15,0],
 ['rush','Priority bid','Prioritetsbud',1.30,6],
 ['express','Flash bid','Blixtbud',1.50,12]
];
/** All three premiums are over the Dutch Harbor base price; the best bids close first. */
export function auctionBids(offer){
 const closesAt=offer?.closesAt??offer?.deadline;
 return bidTerms.map(([id,label,labelSv,multiplier,earlier])=>({id,label,labelSv,multiplier,closesAt:validTime(closesAt)?Math.max(0,closesAt-earlier):0}));
}
function auctionPose(s,site){
 const boat=boatById(s.career?.boat);
 return {...offset(site,site.heading+Math.PI/2,site.beam/2+boat.beam*.56+3),heading:site.heading};
}
function lockRoute(from,to,pace=2){
 return {from:pose(from),to:pose(to),duration:Math.max(7,dist(from,to)*1.5/pace,Math.abs(wrap(to.heading-from.heading))*7)};
}
function routePose(leg,t){
 const p=clamp(t/leg.duration,0,1),u=p*p*(3-2*p),a=leg.from,b=leg.to;
 return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,heading:a.heading+wrap(b.heading-a.heading)*u};
}
function occupied(s,p){
 return [...(s.remotePlayers||[]),...(s.career?.fleet||[])].some(other=>point(other)&&dist(other,p)<24);
}
function canMoor(s,m,site){
 if(!stopped(s,.85)||catchOnboard(s)<=0||!point(s)||!Number.isFinite(s.heading))return false;
 const berth=auctionPose(s,site),heading=site.heading;
 const along=(s.x-berth.x)*Math.cos(heading)+(s.y-berth.y)*Math.sin(heading);
 const across=-(s.x-berth.x)*Math.sin(heading)+(s.y-berth.y)*Math.cos(heading);
 const duration=lockRoute(s,berth).duration;
 return Math.abs(along)<=20&&across>=0&&across<=32&&Math.abs(wrap(s.heading-heading))<=.44&&
  s.hour+(duration+40)/45<m.deadline&&!occupied(s,berth);
}
export function offshoreLocksHelm(m){return m?.kind==='auction'&&['auction-mooring','auction-ready','auction-castoff'].includes(m.phase);}
function auctionPrompt(s,m){
 const site=auctionSite(m),berth=s?auctionPose(s,site):site.approach;
 const entry={...offset(berth,site.heading+Math.PI/2,19),heading:site.heading};
 m.market=site;
 m.bids=auctionBids(m);
 const pct=bid=>Math.round((bid.multiplier-1)*100);
 m.target=marker(m.phase==='auction-open'?entry:m.pose??berth,'Auction boarding lane','Påstigningsfält för auktionen');
 m.target.heading=site.heading;
 m.actions=[];
 if(m.phase==='auction-mooring'){
  m.objective='Coming alongside the buyer. Hold the helm.';
  m.objectiveSv='Lägger till vid köparen. Avvakta med rodret.';
 }else if(m.phase==='auction-ready'){
  m.objective='Secured alongside. Choose an open bid to sell your catch and cast off.';
  m.objectiveSv='Förtöjd vid köparen. Välj ett öppet bud för att sälja fångsten och lägga ut.';
  m.actions=m.bids.filter(b=>s&&s.hour<b.closesAt&&catchOnboard(s)>0).map(b=>{
   const hours=Math.ceil((b.closesAt-s.hour)*2)/2;
   return action(b.id,`${b.label} +${pct(b)}% · ${hours} h left`,`${b.labelSv} +${pct(b)} % · ${hours} h kvar`);
  });
  m.actions.push(action('leave-auction','Cast off without selling','Lägg ut utan att sälja'));
 }else if(m.phase==='auction-castoff'){
  m.objective=m.sale?'Catch sold. Casting off.':'Casting off without selling.';
  m.objectiveSv=m.sale?'Fångsten såld. Lägger ut.':'Lägger ut utan att sälja.';
 }else{
  m.objective='Approach on the marked open side, match the buyer’s heading, and slow below 1.7 kn.';
  m.objectiveSv='Närma dig från den markerade, öppna sidan, följ köparens kurs och sakta ned under 1,7 knop.';
  if(s&&canMoor(s,m,site))m.actions.push(action('auction-moor','Moor alongside','Förtöj långsides'));
 }
 return m;
}
function startCastoff(s,m,site){
 const end={...offset(m.pose??s,site.heading+Math.PI/2,22),heading:site.heading};
 m.phase='auction-castoff';
 m.leg=lockRoute(m.pose??s,end);
 m.work=0;
}
function cleanPose(p,site,max=120){
 return point(p)&&Number.isFinite(p.heading)&&dist(p,site)<max ?pose(p):null;
}
const auction={
 name:'Floating Auction',nameSv:'Flytande auktion',reward:0,duration:96,offshore:true,
 description:'A roving buyer offers a premium for crab and salmon. Meet the ship offshore before the bids close.',
 descriptionSv:'Ett kringresande köparfartyg betalar extra för krabba och lax. Möt det till havs innan buden stänger.',
 eligible(s,offer){
  if(!offer)return false;
  const site=auctionSite(offer);
  return idle(s)&&point(s)&&dist(s,QUAY)>450&&!serviceOnlyQuayAt(s)&&catchOnboard(s)>0&&dist(s,site)<=approachAnnulus&&
   safe(site,250)&&validTime(s.hour)&&(!validTime(offer.closesAt)||s.hour<offer.closesAt);
 },
 start(s,m){
  m.closesAt=validTime(m.closesAt)?Math.min(m.closesAt,m.deadline):m.deadline;
  m.deadline=m.closesAt;
  m.phase='auction-open';m.pose=null;m.sale=null;m.work=0;m.leg=null;
  auctionPrompt(s,m);
  return m.deadline>m.acceptedAt;
 },
 tick(s,m,dt,ctx){
  if(m.phase==='auction-mooring'||m.phase==='auction-castoff'){
   m.work=Math.min(m.leg.duration,m.work+clamp(Number(dt)||0,0,1.5));
   m.pose=routePose(m.leg,m.work);
   Object.assign(s,m.pose,{speed:0});
   if(m.work>=m.leg.duration){
    if(m.phase==='auction-mooring'){m.phase='auction-ready';m.work=0;m.leg=null;}
    else if(m.sale){
     const result=m.sale;
     ctx.complete();
     ctx.notify(result.kg===null?'Catch sold at the Floating Auction.':`Floating Auction: ${result.kg} kg sold. Net +${Math.round(result.net).toLocaleString('en-US')} kr.`,
      result.kg===null?'Fångsten såld på den flytande auktionen.':`Flytande auktion: ${result.kg} kg sålt. Netto +${Math.round(result.net).toLocaleString('sv-SE')} kr.`);
     return;
    }else{ctx.fail('Auction slot released. Your catch is still aboard.','Auktionsplatsen släpptes. Fångsten finns kvar ombord.');return;}
   }
  }else if(m.phase==='auction-ready'){
   Object.assign(s,m.pose,{speed:0});
   if(s.hour+35/45>=m.deadline)startCastoff(s,m,auctionSite(m));
  }
  auctionPrompt(s,m);
 },
 act(s,m,ctx,id){
  const site=auctionSite(m);
  if(id==='auction-moor'&&m.phase==='auction-open'&&canMoor(s,m,site)){
   m.phase='auction-mooring';m.pose=pose(s);m.leg=lockRoute(m.pose,auctionPose(s,site));m.work=0;
  }else if(m.phase==='auction-ready'&&!m.sale&&id==='leave-auction'){
   startCastoff(s,m,site);
  }else if(m.phase==='auction-ready'&&!m.sale&&catchOnboard(s)>0&&s.hour+35/45<m.deadline){
   const bid=auctionBids(m).find(b=>b.id===id&&s.hour<b.closesAt);
   if(!bid)return false;
   const receipt=ctx.sellAuction?.(bid.multiplier);
   if(receipt===true)m.sale={kg:null,net:null};
   else if(receipt&&Number.isFinite(receipt.kg)&&receipt.kg>0&&Number.isFinite(receipt.net))m.sale={kg:receipt.kg,net:receipt.net};
   else return false;
   startCastoff(s,m,site);
  }else return false;
  auctionPrompt(s,m);
  return true;
 },
 read(raw){
  const site=auctionSite(raw),phase=raw.phase,closesAt=validTime(raw.closesAt)?Math.min(raw.closesAt,raw.deadline):raw.deadline;
  if(closesAt<=raw.acceptedAt||!['auction-open','auction-mooring','auction-ready','auction-castoff'].includes(phase))return null;
  let leg=null,at=null,work=0,sale=null;
  if(phase!=='auction-open'){
   at=cleanPose(raw.pose,site);
   if(!at)return null;
  }
  if(phase==='auction-mooring'||phase==='auction-castoff'){
   const from=cleanPose(raw.leg?.from,site),to=cleanPose(raw.leg?.to,site);
   if(!from||!to||dist(from,to)>56)return null;
   leg=lockRoute(from,to);work=clamp(Number(raw.work)||0,0,leg.duration);at=routePose(leg,work);
  }
  if(phase==='auction-castoff'){
   const r=raw.sale;
   if(r?.kg===null&&r?.net===null)sale={kg:null,net:null};
   else if(Number.isFinite(r?.kg)&&r.kg>0&&Number.isFinite(r.net))sale={kg:r.kg,net:r.net};
  }
  return auctionPrompt(null,{phase,closesAt,seed:seedOf(raw),pose:at,leg,work,sale});
 }
};

const clues=[
 ['An elongated steel return; no beacon pulses.','Ett långsmalt ståleko, utan sändarpulser.'],
 ['A dense round return; one intermittent motor-like hum.','Ett tätt, runt eko med ett intermittent motorliknande brum.'],
 ['A broad uneven return with weak, scattered reflections.','Ett brett, ojämnt eko med svaga, spridda reflektioner.'],
 ['A small cluster of echoes laid out in a straight line.','Några små ekon i en rak linje.']
];
const clearEchoes=memo(seed=>{
 const rng=rngFor(0xb10cb09,seed),center=centerFor(rng,350,3800,1350),rotation=rng()*Math.PI*2;
 const p=[-1.6,-.45,.85,2.38].map((a,i)=>offset(center,rotation+a,590+i*165));
 return {center,points:p.every(q=>safe(q,220))?p:p.map((_,i)=>offset(center,rotation+i*Math.PI/2,620)),right:Math.floor(rng()*4)};
});
const echoLabel=i=>`Sonar return ${'ABCD'[i]}`;
const echoLabelSv=i=>`Sonareko ${'ABCD'[i]}`;
const echoIndex=id=>typeof id==='string'&&/^[0-3]$/.test(id)?Number(id):-1;
function clue(i,right){
 return i===right?['Compact rectangular echo; a steady paired pulse on the locator band.','Kompakt, rektangulärt eko med en jämn dubbelpuls på pejlfrekvensen.']:clues[i];
}
function blackBoxPrompt(s,m){
 const {center,points,right}=clearEchoes(seedOf(m));
 m.actions=[];m.markers=[];
 if(m.phase==='recorder-return'){
  m.target=dutch();m.objective='Recorder recovered. Land at Dutch Harbor to turn it in.';
  m.objectiveSv='Färdskrivaren bärgad. Lägg till i Dutch Harbor och lämna in den.';
  return m;
 }
 if(m.phase==='recorder-search'){
  m.target={...marker(center,'Crash search area','Sökområde för haveriet'),approximate:true,radius:1800};
  m.objective='Reach the marked search area. Look for a steady paired locator pulse on a compact echo. The recovery cage has one attempt.';
  m.objectiveSv='Ta dig till sökområdet. Leta efter en jämn dubbelpuls från ett kompakt eko. Bärgningsburen räcker till ett försök.';
  return m;
 }
 if(m.phase==='recorder-lift'){
  m.target=marker(points[m.chosen],echoLabel(m.chosen),echoLabelSv(m.chosen));
  const pct=Math.min(100,Math.floor(m.work/liftTime*100));
  m.objective=`Recovery cage committed · ${pct}% · Stay beside the return. One lift only.`;
  m.objectiveSv=`Bärgningsburen är ute · ${pct} % · Håll dig intill ekot. Bara ett lyft.`;
  return m;
 }
 m.target={...marker(center,'Crash search area','Sökområde för haveriet'),approximate:true,radius:1800};
 m.markers=points.map((p,i)=>{
  const report=m.scans.includes(i)?clue(i,right):null;
  return {...marker(p,echoLabel(i),echoLabelSv(i)),id:i,scanned:!!report,...(report&&{report:report[0],reportSv:report[1]})};
 });
 const next=s&&stopped(s,1.15)?points.map((p,i)=>({i,d:dist(s,p)})).filter(({d})=>d<=blackBoxScanRadius).sort((a,b)=>a.d-b.d)[0]:null;
 if(next&&!m.scans.includes(next.i))m.actions.push(action(`scan-${next.i}`,`Scan return ${'ABCD'[next.i]}`,`Skanna eko ${'ABCD'[next.i]}`));
 if(next&&next.d<=liftRange&&m.scans.includes(next.i))m.actions.push(action(`recover-${next.i}`,`Deploy recovery cage at ${'ABCD'[next.i]}`,`Sänk bärgningsburen vid ${'ABCD'[next.i]}`));
 const latest=m.scans.at(-1),report=latest===undefined?null:clue(latest,right);
 m.objective=`Scan several returns and compare signatures · ${m.scans.length}/4 scanned. One recovery attempt.`+(report?` ${echoLabel(latest)}: ${report[0]}`:'');
 m.objectiveSv=`Skanna flera ekon och jämför signalerna · ${m.scans.length}/4 skannade. Ett bärgningsförsök.`+(report?` ${echoLabelSv(latest)}: ${report[1]}`:'');
 return m;
}
const recorder={
 name:'Black Box Run',nameSv:'Jakten på svarta lådan',reward:1750000,duration:150,
 description:'Compare sonar returns in the crash area and bring the flight recorder back to Dutch Harbor. One recovery attempt.',
 descriptionSv:'Jämför sonarekon i haveriområdet och ta färdskrivaren till Dutch Harbor. Ett bärgningsförsök.',
 start(s,m){m.phase='recorder-search';m.scans=[];m.chosen=null;m.work=0;blackBoxPrompt(s,m);return true;},
 tick(s,m,dt,ctx){
  const {center,points,right}=clearEchoes(seedOf(m));
  if(m.phase==='recorder-search'&&dist(s,center)<1800)m.phase='recorder-scan';
  if(m.phase==='recorder-lift'){
   if(!stopped(s,1.3)||dist(s,points[m.chosen])>125){
    ctx.fail('The recovery cage broke free. No second lift is available.','Bärgningsburen slet sig loss. Det finns inget andra försök.');
    return;
   }
   m.work=Math.min(liftTime,m.work+clamp(Number(dt)||0,0,1.5));
   if(m.work>=liftTime){
    if(m.chosen!==right){ctx.fail('The cage lifted wreckage, not the recorder. No second attempt.','Buren fick upp vrakdelar, inte färdskrivaren. Det finns inget andra försök.');return;}
    m.phase='recorder-return';
    ctx.notify('Recorder onboard. Take it back to Dutch Harbor.','Färdskrivaren är ombord. Ta den till Dutch Harbor.');
   }
  }
  blackBoxPrompt(s,m);
 },
 act(s,m,ctx,id){
  if(m.phase!=='recorder-scan'||m.chosen!==null||!stopped(s,1.15))return false;
  const [verb,index,...rest]=typeof id==='string'?id.split('-'):[];
  const i=echoIndex(index),{points,right}=clearEchoes(seedOf(m));
  if(rest.length||i<0)return false;
  if(verb==='scan'&&dist(s,points[i])<=blackBoxScanRadius&&!m.scans.includes(i)){
   m.scans.push(i);
   const report=clue(i,right);ctx.notify(`${echoLabel(i)}: ${report[0]}`,`${echoLabelSv(i)}: ${report[1]}`);
  }else if(verb==='recover'&&dist(s,points[i])<=liftRange&&m.scans.includes(i)){
   m.chosen=i;m.phase='recorder-lift';m.work=0;
  }else return false;
  blackBoxPrompt(s,m);return true;
 },
 dock(s,m,port,ctx){
  if(port!=='dutch'||m.phase!=='recorder-return')return false;
  ctx.complete();return true;
 },
 read(raw){
  if(!['recorder-search','recorder-scan','recorder-lift','recorder-return'].includes(raw.phase)||
   !Array.isArray(raw.scans)||raw.scans.length>4||raw.scans.some(i=>!Number.isInteger(i)||i<0||i>3))return null;
  const scans=[...new Set(raw.scans)],phase=raw.phase;
  if((phase==='recorder-search'&&scans.length)||scans.length!==raw.scans.length)return null;
  const chosen=raw.chosen;
  if(phase==='recorder-lift'||phase==='recorder-return'){
   if(!scans.includes(chosen)||!Number.isFinite(raw.work)||raw.work<0||raw.work>liftTime)return null;
   if(phase==='recorder-return'&&(clearEchoes(seedOf(raw)).right!==chosen||raw.work<liftTime))return null;
  }else if(chosen!==null)return null;
  return blackBoxPrompt(null,{phase,seed:seedOf(raw),scans,chosen,work:clamp(Number(raw.work)||0,0,liftTime)});
 }
};

export const OFFSHORE_MISSIONS=Object.freeze({auction,'black-box':recorder});

import {REFRIGERATION_PER_RANK,SOUNDER_MEMORY_CELLS} from './balance.mjs?v=0.18.117';
import {SONAR_GRADES} from './sonar-bands.mjs?v=0.18.117';
import {LIGHTING_PROFILES} from './light-upgrades.mjs?v=0.18.117';

// Totals at the rank shown, compared with an untrained/unmodified vessel.
const skillRates={
 work:[8,'deck work rate','arbetstakt på däck'],
 deploy:[10,'pot-setting rate','arbetstakt vid tinsättning'],
 haul:[9,'pot-hauling rate','arbetstakt vid halning'],
 sort:[7,'haul and sorting cycle rate','arbetstakt vid halning och sortering'],
 repair:[15,'repair rate for incidents and temporary fixes','arbetstakt vid incidenter och provisoriska lagningar'],
 fuel:[-4,'fuel or power use','bränsle- eller elförbrukning'],
 price:[2.5,'sale price for ordinary catch','pris vid försäljning av vanlig fångst'],
 bait:[5,'pot fill rate (applied when set)','fyllnadstakt i tinan (räknas vid sättning)'],
 hull:[-4,'wave damage to the hull','vågskador på skrovet'],
 risk:[-5,'incident frequency at the helm and fleet storm strain','incidentfrekvens vid rodret och stormslitage i flottan'],
 net:[10,'salmon net handling rate','arbetstakt vid hantering av laxnät'],
 unload:[10,'unloading rate','arbetstakt vid lossning'],
 service:[-4,'fuel, charging and repair prices','priser för tankning, laddning och reparation'],
 stability:[-5,'visible roll response','synlig rullning'],
};
const partRates={
 hull:[-7,'wave damage to the hull','vågskador på skrovet'],
 crane:[10,'deck work rate','arbetstakt på däck'],
 propeller:[-5,'fuel or power use','bränsle- eller elförbrukning'],
 rudder:[8,'rudder response','roderrespons'],
 pumps:[10,'repair rate for incidents and temporary fixes','arbetstakt vid incidenter och provisoriska lagningar'],
 radio:[-4,'incident frequency at the helm and fleet storm strain','incidentfrekvens vid rodret och stormslitage i flottan'],
 stabilizer:[-7,'visible roll response','synlig rullning'],
 winch:[10,'haul and sorting cycle rate','arbetstakt vid halning och sortering'],
 freezer:[-5,'base bait cost, before rounding','grundkostnad för bete, före avrundning'],
 landing:[8,'unloading rate','arbetstakt vid lossning'],
 workshop:[-5,'fuel, charging and repair prices','priser för tankning, laddning och reparation'],
};
const percent=(n,sv=false)=>`${n<0?'−':'+'}${String(Math.abs(n)).replace('.',sv?',':'.')}%`;
function rate(rank,[amount,en,sv]){
 return [`${percent(rank*amount)} ${en}.`,`${percent(rank*amount,true)} ${sv}.`];
}
const add=(a,en,sv)=>[a[0]+' '+en,a[1]+' '+sv];

export function upgradeBenefit(kind,key,rank){
 const rates=kind==='skill'?skillRates:partRates;
 if(Object.hasOwn(rates,key))return rate(rank,rates[key]);
 if(kind==='skill'){
  if(key==='autoDeploy')return rank===1?['Unlocks Auto Set.','Låser upp Auto Set.']:rate(rank-1,[10,'automatic pot-setting rate','arbetstakt vid automatisk tinsättning']);
  if(key==='autoHaul'){
   const duration=['2 h','1 h 48 min','1 h 36 min','1 h 24 min','1 h 12 min'][rank-1];
   return [`${rank===1?'Unlocks Auto Haul. ':''}Starts automatic hauling after at least ${duration} of soak time.`,`${rank===1?'Låser upp Auto Haul. ':''}Automatisk halning börjar efter minst ${duration} i vattnet.`];
  }
  if(key==='crab'||key==='salmon'){
   const crab=key==='crab',margin=30-rank*5;
   let text=rate(rank,crab?[6,'crab yield','krabbfångst']:[8,'salmon yield','laxfångst']);
   text=rank===1?add(text,`Unlocks ${key} estimates on the chart (±${margin} percentage points before clipping).`,`Visar ${crab?'krabb':'lax'}prognoser på sjökortet (±${margin} procentenheter före avgränsning).`)
    :add(text,`Forecast band narrows to ±${margin} percentage points.`,`Prognosintervallet krymper till ±${margin} procentenheter.`);
   if(crab&&rank===4)return add(text,'Shows the grounds’ migration direction.','Visar åt vilket håll krabbgrunden rör sig.');
   if(crab&&rank===5)return add(text,'Sonar Autolog halves signal noise and records in 1-point steps where you scan.','Sonar Autolog halverar signalbruset och loggar i steg om 1 procentenhet där du skannar.');
   return text;
  }
  if(key==='steer'){
   const text=rate(rank,[7,'rudder response','roderrespons']);
   return rank===1?add(text,'Unlocks Return & Dock.','Låser upp automatisk återfärd och tilläggning.'):rank===2?add(text,'Unlocks automatic approach to your oldest pot.','Låser upp automatisk angöring till din äldsta tina.'):text;
  }
  if(key==='fleet')return [`Hired crew share drops from 30% to ${30-rank}%.`,`Den anställda besättningens andel sjunker från 30% till ${30-rank}%.`];
 }else{
  if(key==='engine')return [`+${(rank*.45*1.94384).toFixed(2)} kn top speed in calm water.`,`+${(rank*.45*1.94384).toFixed(2).replace('.',',')} knop i toppfart på lugnt vatten.`];
  if(key==='tank')return [`+${rank*150} L diesel or kWh battery capacity.`,`+${rank*150} liter diesel eller kWh batterikapacitet.`];
  if(key==='hold')return [`+${rank*250} kg catch capacity.`,`+${rank*250} kg lastkapacitet för fångst.`];
  if(key==='racks')return [`+${rank*4} pot spaces and as many extra pots supplied.`,`+${rank*4} tinplatser och lika många extra tinor ingår.`];
  if(key==='sounderMemory'){
   const cells=SOUNDER_MEMORY_CELLS[rank];
   return [`Keeps up to ${cells.toLocaleString('en-US')} chart cells in the private Autolog trail. The expanded archive stays with your season after you use it.`,
    `Sparar upp till ${cells.toLocaleString('sv-SE')} kartrutor i det privata Autolog-spåret. Det utökade minnet följer din säsong när du har använt det.`];
  }
  if(key==='chiller'){
   const slowdown=Math.round(rank*REFRIGERATION_PER_RANK*100);
   return add(rate(rank,[2,'sale price for ordinary catch','pris vid försäljning av vanlig fångst']),
    `Crab ages ${slowdown}% more slowly while tank circulation works.`,`Krabban åldras ${slowdown}% långsammare när tankcirkulationen fungerar.`);
  }
  if(key==='nets')return rate(rank,[8,'salmon yield on salmon-capable boats','laxfångst på båtar med laxfiske']);
  if(key==='quarters')return [`+${rank} crew berths; +${rank*3.5}% deck work rate from the extra crew.`,`+${rank} kojplatser; +${String(rank*3.5).replace('.',',')}% arbetstakt på däck med större besättning.`];
  if(key==='sonar'){
   const {radius,samples,interval,error}=SONAR_GRADES[rank-1];
   return add(rate(rank,[5,'crab yield','krabbfångst']),
    `${rank===1?'Unlocks sonar. ':''}${radius} m scan radius, ${samples} bottom samples per sweep, ${interval} s refresh at 1× speed and a ±${error}-point signal band.`,
    `${rank===1?'Låser upp ekolodet. ':''}${radius} m skanningsradie, ${samples} bottenprover per svep, uppdatering var ${String(interval).replace('.',',')} s i spelfart 1× och ±${error} procentenheters signalintervall.`);
  }
  if(key==='lights'){
   const reach=Math.round((LIGHTING_PROFILES[rank].range-1)*100);
   return add(rate(rank,[5,'pot-setting rate','arbetstakt vid tinsättning']),`+${reach}% work-light reach, with brighter and wider beams.`,`+${reach}% räckvidd för arbetsljusen, med starkare och bredare ljuskäglor.`);
  }
 }
 return [];
}

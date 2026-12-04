import {upgradeBenefit} from './upgrade-benefits.mjs?v=0.18.127';
// Most disciplines/systems have five ranks; intelligent automation is a separate single purchase.
export const SKILL_SYSTEMS=[
 ['autoDeploy','Automatic pot setting','Automation',4500],
 ['autoHaul','Automatic pot retrieval','Automation',6500],
 ['work','Deck teamwork','Crew',3500],
 ['deploy','Pot rigging','Crew',2800],
 ['haul','Hauler handling','Crew',4000],
 ['sort','Catch sorting','Crew',3200],
 ['repair','Damage control','Safety',6000],
 ['fuel','Economical helm','Navigation',5000],
 ['crab','Crab grounds knowledge','Fishing',5500],
 ['salmon','Salmon reading','Fishing',6500],
 ['price','Market negotiation','Business',8000],
 ['bait','Bait preparation','Fishing',3000],
 ['hull','Heavy weather seamanship','Safety',5500],
 ['risk','Preventive maintenance','Safety',7500],
 ['steer','Skipper navigation','Navigation',20000],
 ['net','Net handling','Fishing',5000],
 ['unload','Landing coordination','Crew',3500],
 ['fleet','Fleet management','Business',10000],
 ['service','Supplier relationships','Business',6000],
 ['stability','Swell anticipation','Navigation',4500]
].map(([key,name,group,base])=>({key,name,group,base}));
export const PART_SYSTEMS=[
 ['engine','Propulsion system','Propulsion',14000],['hull','Hull reinforcement','Hull',18000],
 ['tank','Energy storage','Storage',12000],['hold','Insulated hold','Storage',16000],
 ['racks','Pot racks','Storage',10000],['crane','Hydraulic crane','Deck',20000],
 ['propeller','Efficient propeller','Propulsion',15000],['rudder','Rudder assembly','Propulsion',11000],
 ['sonar','Bottom sounder','Electronics',21000],['sounderMemory','Autolog Memory','Electronics',12500],['nets','Salmon net system','Deck',22000],
 ['chiller','Refrigeration','Storage',24000],['pumps','Emergency pumps','Safety',15000],
 ['radio','Safety communications','Electronics',17000],['stabilizer','Roll stabilizers','Hull',25000],
 ['winch','Pot winch','Deck',18000],['freezer','Bait freezer','Storage',11000],
 ['lights','Deck floodlights','Electronics',9000],['landing','Landing conveyor','Deck',16000],
 ['workshop','Onboard workshop','Safety',20000],['quarters','Crew accommodation','Hull',26000]
].map(([key,name,group,base])=>({key,name,group,base}));
SKILL_SYSTEMS.push({key:'intelligentAutoSet',name:'Intelligent Auto Set',group:'Automation',base:1500000,maxRank:1,description:'Requires Auto Set I and installed sonar. Sets in the two darkest live crab-signal bands only. Speed and pot spacing limits still apply.',descriptionSv:'Kräver Auto Set I och ekolod. Lägger bara i ekolodets två mörkaste nyanser. Fartgräns och avstånd mellan tinor gäller fortfarande.'});
SKILL_SYSTEMS.push({key:'highSpeedHaul',name:'Haul at high speed',group:'Crew',base:20000,maxRank:1,description:'Set and haul crab pots below 7 knots.',descriptionSv:'Sätt och hala krabbtinor under 7 knop.'});
SKILL_SYSTEMS.push({key:'maxSpeedHauling',name:'Max Speed Hauling',group:'Crew',base:200000,maxRank:1,description:'Set and haul crab pots at up to 13 knots.',descriptionSv:'Sätt och hala krabbtinor i upp till 13 knop.'});
SKILL_SYSTEMS.push({key:'pickupAll',name:'Pickup All Pots',group:'Automation',base:1500000,maxRank:1,description:'Requires Auto Haul. Plots a continuous working-side route through all your own pots, oldest first, and enables Auto Haul. Stops when the next pot will not fit; skips buoys whose drifted position is unknown.',descriptionSv:'Kräver Auto Haul. Planerar en rutt på rätt arbetssida och tar egna tinor äldst först. Hoppar över tinor som drivit och ännu inte hittats. Stannar om nästa tina inte ryms i lasten.'});
// The English currency uses the game's fixed 10 SEK per USD conversion.
const ranks=(systems,prefix)=>systems.flatMap(d=>Array.from({length:d.maxRank||5},(_,i)=>{const [description=d.description,descriptionSv=d.descriptionSv]=upgradeBenefit(prefix,d.key,i+1);return {id:`${prefix}-${d.key}-${i+1}`,key:d.key,rank:i+1,maxRank:d.maxRank||5,name:d.maxRank===1?d.name:`${d.name} ${['I','II','III','IV','V'][i]}`,group:d.group,price:Math.round(d.base*(i+1)**2.15/100)*100,description,descriptionSv,requires:i?`${prefix}-${d.key}-${i}`:null};}));
export const SKILLS=ranks(SKILL_SYSTEMS,'skill'),PARTS=ranks(PART_SYSTEMS,'part');
const DESIGNS=[
 ['Ridge','Coastal crabber','starboard',false,24,3,1,1],['Kodiak','Heavy crabber','starboard',false,27,4,.95,1.15],
 ['Twin','Dual-hauler crabber','both',false,28,5,1.02,1.25],['Stern','Aft-wheelhouse crabber','starboard',false,26,4,1,1.1],
 ['Sockeye','Salmon seiner','starboard',true,25,4,1.1,.9],['Frontier','Multi-fishery vessel','both',true,29,6,1,1.3],
 ['Icebound','Ice-strengthened crabber','starboard',false,30,5,.9,1.65],['Swift','Fast long-range seiner','starboard',true,26,4,1.3,1],
 ['Atlas','Factory crabber','both',false,32,7,.95,1.5],['Oceanic','Expedition multi-fishery','both',true,33,8,1.1,1.7],
 ['Classical Guppy','Classic offshore crabber','starboard',false,30,6,1.05,1.5],
 ['Queen Blue','Live crab carrier','starboard',false,32,7,1.0,1.7],
 ['Highwater','Forward-working crabber','starboard',false,32,6,1.03,1.65],
 ['Soundcat','Twin-hull crabber','both',false,30,6,1.14,1.28,'catamaran',13.8],
 ['Breakwater','Deck barge crabber','starboard',false,33,7,.80,1.58,'barge',12.6],
 ['Islander','Side-wheelhouse crabber','both',false,38,8,.95,1.55,'island',13.6],
 ['Rampart','Bow-ramp crabber','both',false,31,7,.86,1.50,'landing',11.6]
];
export const STARTER={id:'nordvind',name:'Nordvind',type:'Crab fishing vessel',price:180000,length:24,beam:7.6,crew:3,hauler:'starboard',salmon:false,capacity:900,pots:8,tank:500,top:6.2,protection:1,color:0};
const electricClass=(d,i)=>i>=7&&[5,8,9].includes(d);
// Higher classes and larger variants carry enough reserves for offshore trips.
const dieselTank=(family,variant)=>Math.round((900+family*430+variant*240+variant**2*24)/50)*50;
const CLASSIC_BOATS=DESIGNS.flatMap(([name,type,hauler,salmon,length,crew,speed,protection,hullStyle,wideBeam],d)=>Array.from({length:10},(_,i)=>({
 id:`boat-${d+1}-${i+1}`,name:`${name}${electricClass(d,i)?' E':''} ${String(i+1).padStart(2,'0')}`,type,group:electricClass(d,i)?'Electric / solar':salmon?'Crab & salmon':'Crab',hauler,salmon,rank:i+1,
 price:Math.round((360000+d*170000)*(1+i*.42)**1.65*(electricClass(d,i)?4.5:1)/1000)*1000,length:(length+i*1.4-(d===7?4:0))*1.2,beam:wideBeam?wideBeam+i*.16:((d===7?9.4:d===3?8.8:7.6)+i*.16)*1.2,...(hullStyle?{hullStyle,bowDock:hullStyle==='landing'}:{}),deckSign:[3,4,10,12].includes(d)?-1:1,rampBow:d===3,forwardWork:d===12,powertrain:electricClass(d,i)?'electric':'diesel',solarKw:electricClass(d,i)?40+i*3:0,
 crew:crew+Math.floor(i/2),capacity:1300+d*180+i*550,pots:12+d*2+i*4,tank:electricClass(d,i)?15000+i*1800:dieselTank(d,i),
 top:(6.4+i*.24)*speed,protection:protection+i*.08,color:d+1,
 description:`${hullStyle==='landing'?'Bow-first docking at service quays; ':''}${electricClass(d,i)?'Solar-assisted battery electric; shore charging; ':''}${[3,4,10,12].includes(d)?'Aft wheelhouse / forward working deck; ':''}${d===3?'Broad ramp bow; ':''}${d===7?'Short wide hull; ':''}${type}; ${hauler==='both'?'port & starboard haulers; alternating cranes halve the pot-setting cycle':hauler+' hauler'}${salmon?'; salmon nets':''}. Size ${i+1}/10.`
})));
const offshoreLineups=[
 ['Stormbreaker','Storm crabber','stormbreaker',54,15.2,8,7.8,2.25,92,15500,'both','Raised reverse bow protects deck work in heavy weather; burns more diesel.'],
 ['Ironline','Rail-gantry crabber','ironline',55,15.5,8,8.0,1.9,112,17500,'starboard','Stages the next pot while running long strings; wider turning circle.'],
 ['Deepwell','Well-deck recovery crabber','deepwell',54,15.0,7,7.5,2.05,64,14000,'starboard','Sets and hauls pots through the central well; can recover heavy finds in rougher seas.'],
 ['Harborhand','Offshore workshop','harborhand',55,16.3,7,7.0,1.85,0,0,'starboard','Mobile workshop for temporary fleet repairs; does not fish.'],
 ['Stillwater','Station-keeping crabber','stillwater',54,15.8,8,7.4,1.92,76,15100,'starboard','Holds position while working pots; uses extra diesel.'],
 ['Full Circle','Rotary-crane crabber','fullcircle',55,15.7,8,7.8,1.95,84,15900,'rotary','One center-mounted 360° crane works both sides without turning the whole vessel.'],
];
const OFFSHORE_BOATS=offshoreLineups.flatMap(([name,type,hullStyle,length,beam,crew,top,protection,pots,capacity,hauler,description],family)=>Array.from({length:10},(_,i)=>({
 id:`boat-${18+family}-${i+1}`,name:`${name} ${String(i+1).padStart(2,'0')}`,type,hullStyle,hauler,rank:i+1,salmon:false,offshore:true,group:hullStyle==='harborhand'?'Fleet support':'Crab',
 length:length+i*1.95,beam:beam+i*.13,crew:crew+Math.floor(i/3),price:Math.round((3900000+family*200000)*(1+i*.36)**1.55/1000)*1000,
 deckSign:hullStyle==='ironline'?-1:1,top:top+i*.18,protection:protection+i*.05,pots:pots?pots+i*4:0,capacity:capacity?capacity+i*670:0,
 powertrain:'diesel',tank:12000+family*230+i*510,color:18+family,description:`${description} Size ${i+1}/10.`
})));
const SKYBRIDGE={id:'boat-24-1',name:'Skybridge',type:'Elevated aft-bridge crabber',group:'Crab',hullStyle:'skybridge',hauler:'starboard',
 rank:10,salmon:false,offshore:true,length:75.5,beam:17.6,crew:10,price:14300000,deckSign:1,top:8.2,protection:2.06,
 pots:156,capacity:22400,powertrain:'diesel',tank:18400,color:24,
 description:'Elevated wheelhouse on two aft towers and sheltered pot storage below. The rail feeder prepares the next pot while the crane works, shortening the setting cycle by 18%.'};
const NIGHTGLASS={id:'boat-25-1',name:'Nightglass',type:'Enclosed bow-work crabber',group:'Crab',hullStyle:'nightglass',hauler:'starboard',
 rank:10,salmon:false,offshore:true,length:70.8,beam:16.5,crew:7,price:148500000,deckSign:1,top:8.4,protection:2.31,
 pots:136,capacity:21500,powertrain:'diesel',tank:19200,color:25,
 description:'Low enclosed deck with an aft wheelhouse, a compact bow crane and a reversible pot elevator. Separate crab chute and deep V12 diesel.'};
const LONGWAKE={id:'boat-26-1',name:'Longwake',type:'Stern-roller string crabber',group:'Crab',hullStyle:'longwake',hauler:'stern',
 rank:10,salmon:false,offshore:true,length:73.6,beam:13.8,crew:9,price:12500000,deckSign:1,top:8.5,protection:1.87,
 pots:112,capacity:19600,powertrain:'diesel',tank:16600,color:26,
 description:'Set 2–12 pots through the stern roller. Pick up either end buoy and winch the whole line in without sailing along it.'};
const SPLIT_BOW={id:'boat-27-1',name:'Forkwake',type:'Split-bow crabber',group:'Crab',hullStyle:'splitbow',hauler:'bow',
 rank:10,salmon:false,offshore:true,length:76.8,beam:30.8,crew:9,price:14800000,deckSign:1,top:7.9,protection:1.92,
 pots:138,capacity:22400,powertrain:'diesel',tank:19200,color:27,
 description:'Wide circular deck and offset starboard wheelhouse. Set and haul through the open bow; approach a buoy head-on to bring it between the two bows.'};
export const BOATS=[...CLASSIC_BOATS,...OFFSHORE_BOATS,SKYBRIDGE,NIGHTGLASS,LONGWAKE,SPLIT_BOW];
// Keep retired hull IDs resolvable for existing seasons, fleets and multiplayer peers.
export const SHOP_BOATS=BOATS.filter(b=>b.hullStyle!=='stormbreaker'&&b.hullStyle!=='harborhand');
export const boatById=id=>id==='nordvind'?STARTER:BOATS.find(b=>b.id===id)||STARTER;

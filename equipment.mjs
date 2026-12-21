import {shopReady} from './career.mjs?v=0.18.132';

const buoys=[
 ['Harbor Stripe','Hamnrand','spar','#e38d37','#f8e9ba','amber','double'],
 ['Polar Bell','Polarklocka','bell','#e5ece8','#214d79','blue','beacon'],
 ['Tangerine Orb','Mandarinklot','orb','#f28f31','#5c2021','amber','single'],
 ['Red Lantern','Röd lanternboj','cage','#a83330','#ecd6a5','red','steady'],
 ['Bering Barrel','Beringsfat','barrel','#775044','#f6bf7d','amber','double'],
 ['North Star','Nordstjärnan','cross','#285b91','#f3e8cd','white','single'],
 ['Sea Glass','Havsglas','teardrop','#41a597','#e7f2e5','green','steady'],
 ['Black Ice','Svartis','diamond','#31364f','#a0abd6','purple','double'],
 ['Rescue Ring','Räddningsring','ring','#ed562c','#e7d8c1','red','beacon'],
 ['Whitecap','Vågtopp','cat','#dcefee','#338c91','white','double'],
 ['Aurora Float','Norrskensflöte','orb','#338f64','#c5a1dd','green','beacon'],
 ['Copper Crown','Kopparkrona','cage','#b3674c','#dbc475','amber','single'],
 ['Night Signal','Nattsignal','spar','#2e3746','#d2dd55','green','steady'],
 ['Kodiak Cone','Kodiakkonen','cone','#ebaa32','#672c28','amber','beacon'],
 ['Glacier Capsule','Glaciärkapsel','capsule','#82d5e0','#ebf1f0','blue','single'],
 ['Midnight Twin','Midnattstvilling','cat','#3b3d60','#cb6ebb','purple','steady'],
 ['Crimson Drum','Karmosintrumma','barrel','#8c2734','#f3e8d5','red','double'],
 ['Kelp Comet','Tångkomet','teardrop','#6e833c','#e8bf57','green','single'],
 ['Frost Prism','Frostprisma','diamond','#b6c8d6','#347b9e','blue','double'],
 ['Beacon Tower','Fyrtornet','tower','#742651','#e3c18d','purple','beacon']
];
export const BUOY_STYLES=Object.freeze(buoys.map(([name,nameSv,shape,color,trim,lamp,signal],i)=>Object.freeze({
 id:'buoy-'+String(i+1).padStart(2,'0'),kind:'buoy',group:'Buoy Styles',name,nameSv,shape,color,trim,lamp,signal,price:5000000,
 description:'Cosmetic buoy. Changes the look and lamp only, never the catch.',descriptionSv:'Kosmetisk boj. Ändrar utseende och lampa, inte fångsten.'
})));
const buoyById=new Map(BUOY_STYLES.map(style=>[style.id,style]));
export const buoyStyle=key=>buoyById.get(key)??null;

export const EQUIPMENT=Object.freeze([
 {id:'standard',kind:'pot',name:'Standard Pot',nameSv:'Standardtina',group:'Crab Pots',price:0,capacity:90,rate:1,soak:36,
  description:'Balanced 90 kg pot. Bait lasts 36 hours.',descriptionSv:'Allroundtina för 90 kg. Betet håller i 36 timmar.'},
 {id:'quickfill',kind:'pot',name:'Quickfill Pot',nameSv:'Snabbtina',group:'Crab Pots',price:180000,capacity:75,rate:1.4,soak:36,
  description:'Fills 40% faster in the same conditions, but holds only 75 kg. Best for short strings and quicker returns.',descriptionSv:'Fylls 40 % snabbare under samma förhållanden, men rymmer bara 75 kg. Passar kortare rundor.'},
 {id:'deepbasket',kind:'pot',name:'Deep Basket',nameSv:'Djuptina',group:'Crab Pots',price:320000,capacity:135,rate:.9,soak:70,
  description:'Holds up to 135 kg. Fills 10% slower, but the bait keeps working for up to 70 hours.',descriptionSv:'Rymmer upp till 135 kg. Fylls 10 % långsammare, men betet fortsätter verka i upp till 70 timmar.'},
 {id:'crawler',kind:'pot',name:'Crawler Pots',nameSv:'Vandrande tinor',group:'Crab Pots',price:1000000000,capacity:90,rate:1,soak:36,
  description:'An individual pot walks to a nearby richer patch in the same fishing zone. Its buoy follows and bait starts working when it settles. Linked strings stay fixed.',
  descriptionSv:'En fristående tina vandrar till en närliggande plats med mer krabba i samma fiskezon. Bojen följer med och betet verkar när tinan stannat. Sammanlänkade tinor ligger kvar.'},
 {id:'fill-sensor',kind:'addon',name:'Pot Fill Sensor',nameSv:'Fyllnadssensor',group:'Add-ons',price:95000,
  description:'Automatically fits newly set pots. Read the catch weight and capacity above the buoy before hauling.',descriptionSv:'Monteras på nya tinor. Se fångstvikt och kapacitet vid bojen innan du drar upp tinan.'},
 {id:'repellent',kind:'consumable',maxStock:20,name:'Crab Repellent',nameSv:'Krabbskrämma',group:'Consumables',price:20000000,
  description:'One use. Halves an opponent’s pot filling within 120 m of their nearest eligible buoy for up to eight game hours. It does not remove existing catch.',descriptionSv:'Engångsbehållare. Halverar fyllnadstakten i konkurrentens tinor inom 120 m från närmaste tillgängliga boj i upp till åtta speltimmar, utan att ta bort befintlig fångst.'},
 {id:'standard-buoy',kind:'buoy',name:'Standard Buoy',nameSv:'Standardboj',group:'Buoy Styles',price:0,shape:'spar',color:'#e38d37',lamp:'amber',
  description:'Original orange pot buoy, included by default.',descriptionSv:'Den ursprungliga orange bojen ingår från början.'},
 ...BUOY_STYLES
].map(Object.freeze));
const byId=new Map(EQUIPMENT.map(item=>[item.id,item]));
export const potProfile=key=>byId.get(key)?.kind==='pot'?byId.get(key):byId.get('standard');
export function readEquipment(raw){
 const ownedBuoys=BUOY_STYLES.filter(style=>Array.isArray(raw?.ownedBuoys)&&raw.ownedBuoys.includes(style.id)).map(style=>style.id);
 const quickfill=raw?.quickfill===true,deepbasket=raw?.deepbasket===true,crawler=raw?.crawler===true;
 return {
  quickfill,deepbasket,crawler,ownedBuoys,buoy:ownedBuoys.includes(raw?.buoy)?raw.buoy:null,
  pot:raw?.pot==='quickfill'&&quickfill?'quickfill':raw?.pot==='deepbasket'&&deepbasket?'deepbasket':raw?.pot==='crawler'&&crawler?'crawler':'standard',
  sensor:raw?.sensor===true,
  repellent:Number.isSafeInteger(raw?.repellent)?Math.max(0,Math.min(20,raw.repellent)):0
 };
}
export function equipmentStatus(s,id){
 const e=readEquipment(s.equipment);
 if(id==='repellent')return {owned:e.repellent>0,equipped:false,count:e.repellent};
 if(id==='standard-buoy')return {owned:true,equipped:e.buoy===null,count:null};
 if(buoyById.has(id))return {owned:e.ownedBuoys.includes(id),equipped:e.buoy===id,count:null};
 if(id==='fill-sensor')return {owned:e.sensor,equipped:e.sensor,count:null};
 return {owned:id==='standard'||id==='quickfill'&&e.quickfill||id==='deepbasket'&&e.deepbasket||id==='crawler'&&e.crawler,equipped:id===e.pot,count:null};
}
export function useEquipmentPurchase(s,id){
 const item=byId.get(id);
 if(!item)return {ok:false,message:'Unknown equipment.'};
 if(!shopReady(s))return {ok:false,message:'Equipment is only available while secured at Dutch Harbor.'};
 const e=readEquipment(s.equipment),status=equipmentStatus(s,id);
 if(item.kind==='pot'&&status.owned){e.pot=id;s.equipment=e;return {ok:true,message:'Pot selected for future sets.'};}
 if(item.kind==='buoy'&&status.owned){e.buoy=id==='standard-buoy'?null:id;s.equipment=e;return {ok:true,message:'Buoy style selected for future sets.'};}
 if(item.kind==='addon'&&status.owned)return {ok:false,message:'Equipment already owned.'};
 if(id==='repellent'&&e.repellent>=20)return {ok:false,message:'Equipment storage is full.'};
 if(!Number.isFinite(s.money)||s.money<item.price)return {ok:false,message:'Not enough cash for this equipment.'};
 if(item.kind==='pot'){e[id]=true;e.pot=id;}
 else if(item.kind==='buoy'){e.ownedBuoys.push(id);e.buoy=id;}
 else if(item.kind==='addon')e.sensor=true;
 else e.repellent++;
 s.money-=item.price;s.equipment=e;return {ok:true,message:'Equipment purchased.'};
}
export function equipmentForPot(s,isVolkov=false){
 const e=readEquipment(s.equipment);
 return {...(!isVolkov&&e.pot!=='standard'?{potModel:e.pot}:{}),...(e.sensor?{fillSensor:true}:{}),...(e.buoy?{buoyStyle:e.buoy}:{})};
}
export function normalizePotEquipment(p){
 if(p.volkov||!['quickfill','deepbasket','crawler'].includes(p.potModel))delete p.potModel;
 if(p.fillSensor!==true)delete p.fillSensor;
 if(!buoyById.has(p.buoyStyle))delete p.buoyStyle;
 return p;
}

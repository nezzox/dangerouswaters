import {PARTS,SKILLS,boatById} from './catalog.mjs?v=0.18.106';
import {skillRank} from './career.mjs?v=0.18.106';

const MAX_ORDERS=40;
const catalog=new Map([...PARTS.map(p=>({...p,kind:'parts'})),...SKILLS.map(p=>({...p,kind:'skills'}))].map(p=>[p.id,p]));
export const fleetUpgradeItem=id=>catalog.get(id);
export function normalizeFleetOrders(raw){
 return Array.isArray(raw)?[...new Set(raw.slice(0,MAX_ORDERS).filter(id=>catalog.has(id)))]:[];
}

export const vesselUpgradeRank=(career,parts,item)=>item.kind==='skills'?skillRank(career,item.key):parts[item.key]||0;
function prerequisite(boat,career,parts,item){
 if(item.key==='nets'&&!boatById(boat.boat).salmon)return 'A salmon-capable hull is required.';
 if(item.key==='intelligentAutoSet'){
  if(!skillRank(career,'autoDeploy'))return 'Purchase Auto Set I first.';
  if(!parts.sonar)return 'Install a sonar before enabling Intelligent Auto Set.';
 }
 if(item.key==='pickupAll'&&!skillRank(career,'autoHaul'))return 'Purchase Auto Haul I first.';
 return '';
}
export function fleetOrderPlans(s,b){
 const parts={...b.parts},vesselSkills={...b.skills},career={skills:s.career.skills,vesselSkills};
 for(const id of normalizeFleetOrders(b.upgradeOrders)){
  const item=fleetUpgradeItem(id),rank=vesselUpgradeRank(career,parts,item);
  if(rank===item.rank-1&&!prerequisite(b,career,parts,item))(item.kind==='parts'?parts:vesselSkills)[item.key]=item.rank;
 }
 return {career,parts};
}
export function fleetOrderBlock(s,b,item,plan){
 if(!b||b.salePending)return 'Vessel unavailable.';
 if(!item)return 'Unknown item.';
 if(item.kind==='skills'&&b.captain===null)return 'Hire a captain before ordering personal training.';
 if(b.upgradeOrders?.includes(item.id))return 'Already queued.';
 if(b.upgradeRequest?.status==='approved'&&b.upgradeRequest.itemId===item.id)return 'Already prepaid.';
 const {career,parts}=plan||fleetOrderPlans(s,b);
 const rank=vesselUpgradeRank(career,parts,item);
 if(rank>=item.rank)return 'Already owned.';
 if(rank!==item.rank-1)return 'Purchase the previous rank first.';
 if((b.upgradeOrders?.length||0)>=MAX_ORDERS)return 'This vessel’s upgrade queue is full.';
 return prerequisite(b,career,parts,item);
}

export function buyFleetOrders(s,b){
 const bought=[];
 if(b.salePending||!b.upgradeOrders?.length)return bought;
 const pending=normalizeFleetOrders(b.upgradeOrders),career={skills:s.career.skills,vesselSkills:b.skills??={}},parts=b.parts??={};
 let progressed;
 // Orders can remain waiting for funds/prerequisites. Independent funded orders are not blocked.
 do{
  progressed=false;
  for(let i=0;i<pending.length;i++){
   const item=fleetUpgradeItem(pending[i]),rank=vesselUpgradeRank(career,parts,item);
   if(rank<item.rank){
    if(item.kind==='skills'&&b.captain===null||item.rank!==rank+1||prerequisite(b,career,parts,item)||!Number.isFinite(s.money)||s.money<item.price)continue;
    s.money-=item.price;
    (item.kind==='parts'?parts:career.vesselSkills)[item.key]=item.rank;
    if(item.key==='racks'&&b.inventoryTracked)b.deck+=4;
    bought.push(item);
   }
   pending.splice(i--,1);progressed=true;
  }
 }while(progressed&&pending.length);
 b.upgradeOrders=pending;
 return bought;
}

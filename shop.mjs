import {isHarborhand} from './harborhand.mjs?v=0.18.132';
import {STORM_SYSTEMS} from './storm-systems.mjs?v=0.18.132';
import {conditions} from './simulation.mjs?v=0.18.137';
import {CAPTAIN_FEE,captainCandidates,captainStyle} from './captains.mjs?v=0.18.132';
import {RARE_CATCHES,rareValue,rareCount} from './rare-catch.mjs?v=0.18.132';
import {boatPreview} from './boat-preview.mjs?v=0.18.137';
import {translateText,localizeTree,toInternalMoney,getLanguage} from './i18n.mjs?v=0.18.137';
import {SKILLS,PARTS,SHOP_BOATS,boatById} from './catalog.mjs?v=0.18.132';
import {buyItem,buyBoat,switchOwnedBoat,vesselStats,tradeValue,inHarbor,shopReady,upgradePrerequisite,takeLoan,creditLimit} from './career.mjs?v=0.18.137';
import {answerCaptain,answerFleetUpgrade,toggleFleetService,sellFleetVessel,fleetSaleValue,fleetStats,readFleetMessages,takeFleetCommand,fleetCommandBlock,queueFleetUpgrade,cancelFleetUpgrade,fleetUpgradePort,captainManagementBlock,dismissFleetCaptain,hireFleetCaptain,replaceFleetCaptain,transferFleetCaptain,recallFleetCaptain,releaseFleetCaptain,harborhandFleetOffer,useHarborhand} from './fleet.mjs?v=0.18.137';
import {fleetUpgradeItem,fleetOrderPlans,fleetOrderBlock,vesselUpgradeRank} from './fleet-orders.mjs?v=0.18.137';
import {EQUIPMENT,equipmentStatus,useEquipmentPurchase} from './equipment.mjs?v=0.18.137';
const kr=n=>`${Math.round(n).toLocaleString('en-US')} kr`;
const lampPaint={amber:'#ffb852',blue:'#66b6ff',red:'#f36664',white:'#f1ece1',green:'#66d792',purple:'#c58bf0'};
const benefit=item=>getLanguage()==='sv'&&item.descriptionSv?item.descriptionSv:item.description;
const searchCatalog=(item,q)=>`${item.name} ${item.description} ${item.group} ${item.nameSv||translateText(item.name)} ${item.descriptionSv||translateText(item.description)} ${translateText(item.group)}`.toLowerCase().includes(q);
const benefitLine=item=>{const el=node('p',benefit(item));if(item.descriptionSv)el.translate=false;return el;};
const node=(tag,text,className)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el;};
export function createShop(getState,onChange,commandBlock=()=>''){
 const dialog=document.getElementById('career'),content=document.getElementById('career-content'),status=document.getElementById('career-status'),search=document.getElementById('shop-search'),group=document.getElementById('shop-group'),filters=document.getElementById('shop-filters');let category='skills',selected=null,saleConfirm=null,fleetTarget=null,fleetCategory='parts',recruitment=null,staffFrom=null,dismissConfirm=null,changeSignature='';
 const button=(text,action,disabled=false)=>{const b=node('button',text);b.type='button';b.disabled=disabled;b.onclick=action;return b;};
 document.querySelector('.career-tabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();e.stopPropagation();const tabs=[...document.querySelectorAll('[data-shop-tab]')].filter(b=>!b.hidden),at=tabs.indexOf(document.activeElement),next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(at+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[next].click();tabs[next].focus();});
 const setStatus=message=>{status.textContent=message;localizeTree(dialog);};
 const apply=r=>{status.textContent=r.message;onChange();render();};
 const changeFleetCatalog=key=>{fleetCategory=key;search.value='';groups();render();content.querySelector(`[data-fleet-category=${key}]`)?.focus();};
 function groups(){
  const key=fleetTarget?fleetCategory:category,items=key==='skills'?SKILLS:key==='parts'?PARTS:key==='equipment'?EQUIPMENT:SHOP_BOATS;
  group.replaceChildren(new Option(key==='equipment'?'All equipment':'All disciplines / systems',''));
  for(const g of new Set(items.map(x=>x.group)))group.add(new Option(g,g));
 }
 function selectTab(tab){
  category=tab;
  selected=null;fleetTarget=null;recruitment=null;staffFrom=null;dismissConfirm=null;search.value='';groups();status.textContent='';render();
 }
 function open(tab='skills'){selectTab(tab);dialog.showModal();}
 document.getElementById('career-close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{document.getElementById('world').focus();onChange();});
 for(const b of document.querySelectorAll('[data-shop-tab]'))b.onclick=()=>selectTab(b.dataset.shopTab);
 search.oninput=()=>{render();};group.onchange=()=>{render();};
 function render(){
  renderContent();
  if(!selected)content.append(button('RETURN TO TOP',()=>{
   content.scrollTop=0;dialog.scrollTop=0;
   document.getElementById('shop-tab-'+category)?.focus({preventScroll:true});
  }));
  localizeTree(dialog);
 }
 function renderContent(){const s=getState(),stats=vesselStats(s),fleetBoat=fleetTarget&&s.career.fleet.find(b=>b.id===fleetTarget&&!b.salePending);if(!fleetBoat)fleetTarget=null;
 if(category==='equipment'&&!inHarbor(s)){category='fleet';search.value='';groups();}
 document.getElementById('career-balance').textContent=`${kr(s.money)} · Debt ${kr(s.career.debt)}`;document.getElementById('career-heading').textContent=recruitment?.replace?'Change captain':recruitment?'Captain recruitment':staffFrom?'Captain reassignment':selected?'Commission a vessel':fleetBoat?'Upgrade vessel: '+fleetBoat.name:category==='fleet'?'Your fishing company':category==='finance'?'Finance & saved season':category==='collection'?'Special catch collection':'Dutch Harbor chandlery';
 for(const b of document.querySelectorAll('[data-shop-tab]')){b.id='shop-tab-'+b.dataset.shopTab;b.setAttribute('aria-controls','career-content');b.tabIndex=category===b.dataset.shopTab?0:-1;if(b.dataset.shopTab==='collection')b.textContent='SPECIAL CATCHES · '+RARE_CATCHES.length;if(b.dataset.shopTab==='boats')b.textContent='VESSELS · '+SHOP_BOATS.length;b.setAttribute('aria-selected',String(category===b.dataset.shopTab));b.hidden=!inHarbor(s)&&['skills','parts','equipment','boats'].includes(b.dataset.shopTab);}
 content.setAttribute('role','tabpanel');content.setAttribute('aria-labelledby','shop-tab-'+category);filters.hidden=!!recruitment||!!staffFrom||!!selected||!fleetBoat&&['fleet','finance','collection'].includes(category);content.replaceChildren();
 if(recruitment){renderRecruitment(s);return;}
 if(staffFrom){renderReassignment(s);return;}
 if(selected){renderExchange(s,stats);return;}
 if(fleetBoat){renderFleetCatalog(s,fleetBoat);return;}
 if(category==='fleet'){renderFleet(s);return;}
 if(category==='finance'){renderFinance(s);return;}
 if(category==='collection'){renderCollection(s);return;}
 if(category==='equipment'){renderEquipment(s);return;}
 const all=category==='skills'?SKILLS:category==='parts'?PARTS:[...SHOP_BOATS].sort((a,b)=>a.rank-b.rank||a.price-b.price),q=search.value.toLowerCase(),items=all.filter(x=>(!group.value||x.group===group.value)&&searchCatalog(x,q));
 if(category!=='boats')content.append(node('p','Bonuses show the total at that rank, compared with rank 0.','catalog-caption'));
 content.append(node('p',`${all.length} ${category} · ${items.length} matching · ${category==='skills'?'Company-wide training; most disciplines have five ranks.':category==='parts'?'Hull-mounted systems; five cumulative grades. Parts remain with their vessel.':'Most vessel families come in ten sizes. Prices include a commissioned, fueled hull.'}`,'catalog-caption'));
 if(!inHarbor(s))content.append(node('p','Purchases are available in harbor only.','shop-warning'));
 const grid=node('div',undefined,'catalog-grid');for(const item of items){const card=node('article',undefined,'catalog-card'),owned=category==='boats'?s.career.boat===item.id:(category==='skills'?s.career.skills:s.career.parts)[item.key]>=item.rank;card.append(node('div',`${item.group} · ${category==='boats'?item.length.toFixed(1)+' M':'RANK '+item.rank+' / '+item.maxRank}`,'eyebrow'),node('h3',item.name),benefitLine(item));
 if(category==='boats'){
  card.style.contentVisibility='auto';
  card.style.containIntrinsicSize='240px 420px';
  card.prepend(boatPreview(item,{lazy:true}));
 }
 if(category==='boats')card.append(node('p',`${item.capacity.toLocaleString('en-US')} kg hold · ${item.pots} pots · ${item.crew} crew · ${(item.top*1.94384).toFixed(1)} kn · ${item.tank} L`,'catalog-spec'));
 const blocked=category==='boats'?'':upgradePrerequisite(s.career,s.career.parts,item.key,stats.salmon);
 const action=button(owned&&category!=='boats'?'OWNED':category==='boats'?'REVIEW EXCHANGE':'BUY · '+kr(item.price),()=>{if(category==='boats'){selected=item;render();}else apply(buyItem(s,category,item.id));},(owned&&category!=='boats')||!shopReady(s)||(category!=='boats'&&(s.money<item.price||((category==='skills'?s.career.skills:s.career.parts)[item.key]||0)!==item.rank-1||!!blocked)));
 card.append(node('strong',kr(item.price),'catalog-price'),action);if(!owned&&item.rank>1&&category!=='boats')card.append(node('small','Requires the previous rank.'));if(blocked&&!owned)card.append(node('small',blocked));grid.append(card);}
 content.append(grid);if(!items.length)content.append(node('p','No matching items. Try another search.'));
 }
 function renderEquipment(s){
  const q=search.value.trim().toLowerCase(),ready=shopReady(s);
  content.append(node('p','Pot models and the fill sensor apply to newly set crab pots. With the sensor fitted, check the fill above the pot before hauling it.','catalog-caption'));
  if(!ready)content.append(node('p','Stop in harbor and finish all work before purchasing.','shop-warning'));
  const grid=node('div',undefined,'catalog-grid');
  for(const item of EQUIPMENT){
   if((group.value&&item.group!==group.value)||!searchCatalog(item,q))continue;
   const state=equipmentStatus(s,item.id),consumable=Number.isInteger(state.count);
   const mount=item.kind==='mount';
   const equippable=mount||item.kind==='pot'||item.kind==='buoy';
   const buy=consumable||!state.owned,done=!mount&&!consumable&&(equippable?state.equipped:state.owned);
   const card=node('article',undefined,'catalog-card');card.dataset.equipmentId=item.id;card.dataset.equipmentKind=item.kind;
   const heading=node('h3',getLanguage()==='sv'&&item.nameSv?item.nameSv:item.name);
   if(item.nameSv)heading.translate=false;
   card.append(node('div',item.group,'eyebrow'),heading);
   if(item.kind==='buoy'){
    const swatches=node('div');swatches.setAttribute('role','img');swatches.setAttribute('aria-label','Buoy paint and lamp colors');swatches.style.display='flex';swatches.style.gap='6px';
    for(const [color,dot] of [[item.color,false],[lampPaint[item.lamp]||item.lamp,true]]){
     if(typeof color!=='string'||!/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(color))continue;
     const sample=node('span');sample.style.cssText=`display:block;width:${dot?11:21}px;height:11px;border:1px solid #91a5a5;border-radius:${dot?'50%':'3px'};`;sample.style.backgroundColor=color;swatches.append(sample);
    }
    if(swatches.childElementCount)card.append(swatches);
   }
   card.append(benefitLine(item));
   if(mount){
    const detail=!state.compatible?'Pot Launcher will not fit this vessel.':state.craneConflict&&!state.equipped?
     'The Dual Deck Crane occupies this vessel’s equipment bay.':state.equipped?
     'MOUNTED · 3 POT SLOTS RESERVED':state.owned?'OWNED · NOT MOUNTED':'Requires a berth and all gear recovered.';
    card.append(node('small',detail));
   }
   if(state.blocked&&!state.owned)card.append(node('small',state.blocked));
   if(consumable)card.append(node('small','Canisters aboard: '+state.count),node('small','Use near a competitor’s pot at sea. Each use consumes one canister.'));
   if(buy&&item.price>0)card.append(node('strong',kr(item.price),'catalog-price'));
   else if(!item.price&&equippable)card.append(node('strong','Standard kit','catalog-price'));
   const full=consumable&&Number.isInteger(item.maxStock)&&state.count>=item.maxStock;
   const action=mount?!state.compatible?'INCOMPATIBLE':state.equipped?'REMOVE':state.owned?'MOUNT':'BUY & MOUNT':full?'STORAGE FULL':done?(equippable?'EQUIPPED':'INSTALLED'):buy?(equippable?'BUY & EQUIP':'BUY'):'EQUIP';
   card.append(button(!full&&buy&&item.price>0?action+' · '+kr(item.price):action,()=>apply(useEquipmentPurchase(s,item.id)),
    !ready||done||full||!!state.blocked||buy&&s.money<item.price||mount&&(!state.compatible||state.craneConflict&&!state.equipped||!s.moored||s.pots.length>0||s.nets?.length>0||!!s.longwakeWork)));
   grid.append(card);
  }
  content.append(grid);if(!grid.childElementCount)content.append(node('p','No matching items. Try another search.'));
 }
 const emptyExchange=(s,b,mode)=>mode!=='dispatch'&&(s.career.boat===b.id||s.cargo>0||s.salmon>0||rareCount(s)>0||s.pots.length>0||s.nets.length>0);
 function completeAcquisition(s,b,mode,candidateId){
  const r=buyBoat(s,b.id,mode,candidateId);
  if(r.ok){selected=null;recruitment=null;}
  apply(r);if(r.ok&&mode!=='dispatch')onChange('boat',r);
 }
 function renderExchange(s,stats){
  const b=selected,value=tradeValue(s),section=node('section',undefined,'exchange');
  section.append(boatPreview(b),node('div','VESSEL ACQUISITION','eyebrow'),node('h3',b.name),node('p',b.description),node('p','New vessel price: '+kr(b.price)),
   node('p',`${stats.name} → ${b.name} · Hold ${stats.capacity} → ${b.capacity} kg · Crew ${stats.crew} → ${b.crew} · Pots ${stats.potCapacity} → ${b.pots} · Length ${stats.length.toFixed(1)} → ${b.length.toFixed(1)} m.`),
   node('p','Retrieve all pots/nets and unload catch before exchanging. Company training is shared. Personal skills follow the captain. Installed parts stay on the hull.','shop-warning'));
  const choices=node('div',undefined,'exchange-options');
  for(const [mode,title,explain,cost] of [
   ['sell','Trade in your current vessel',`Trade-in allowance ${kr(value)} (65% of hull and installed equipment).`,b.price-value],
   ['captain','Hire a captain for the old vessel',`${kr(CAPTAIN_FEE)} hiring fee. Supplies require your approval.`,b.price+CAPTAIN_FEE],
   ['keep','Store your current vessel','Keep it in port and switch back from the fleet tab.',b.price],
   ['dispatch','Dispatch the new vessel','Keep command of your current vessel and hire a captain for the new one.',b.price+CAPTAIN_FEE]]){
   const card=node('article',undefined,'catalog-card'),hiring=mode==='captain'||mode==='dispatch';
   const label=hiring?'CHOOSE CAPTAIN':mode==='sell'?'CONFIRM TRADE-IN':'BUY & STORE CURRENT';
   card.append(node('h3',title),node('p',explain),node('strong',(cost<0?'You get back: ':'Due now: ')+kr(Math.abs(cost)),'catalog-price'),
    button(label,()=>{
     if(hiring){recruitment={boatId:b.id,mode};render();return;}
     completeAcquisition(s,b,mode);
    },!shopReady(s)||s.money<cost||!!emptyExchange(s,b,mode)));
   choices.append(card);
  }
  section.append(choices,button('← BACK TO VESSELS',()=>{selected=null;render();}));content.append(section);
 }
 function captainRanks(skills){
  return Object.entries(skills||{}).map(([key,rank])=>SKILLS.find(skill=>skill.key===key&&skill.rank===rank)?.name).filter(Boolean).join(' · ');
 }
 function renderRecruitment(s){
  const target=recruitment,replacing=target.replace===true,buy=target.boatId?SHOP_BOATS.find(b=>b.id===target.boatId):null,
   existing=target.vesselId&&[...s.career.fleet,...s.career.storedBoats].find(b=>b.id===target.vesselId);
  const name=buy?(target.mode==='captain'?vesselStats(s).name:buy.name):existing&&boatById(existing.boat).name;
  const back=button(buy?'← BACK TO ACQUISITION':'← BACK TO FLEET',()=>{recruitment=null;render();});
  content.append(back);
  if(!name){content.append(node('p','Vessel unavailable.','shop-warning'));return;}
  const price=CAPTAIN_FEE+(buy?.price||0),block=buy?(!shopReady(s)||emptyExchange(s,buy,target.mode)?'Dock and prepare the vessel first.':''):captainManagementBlock(s,existing);
  if(replacing)content.append(node('p','Current captain: '+(existing.captain?.name||'No hired captain'),'catalog-caption'));
  content.append(node('h3',(replacing?'Choose a replacement for ':'Recruit for ')+name),node('p',`Hiring fee ${kr(CAPTAIN_FEE)} · Due now: ${kr(price)}. The shortlist changes each in-game day or when a candidate is hired.`,'catalog-caption'));
  if(block)content.append(node('p',replacing&&existing?.pausedByCompany?'Returning with gear and catch. You can choose a replacement after unloading.':block,'shop-warning'));
  if(replacing&&block&&existing?.captain&&!existing.salePending&&!existing.pausedByCompany)content.append(button('RECALL TO HARBOR',()=>apply(recallFleetCaptain(s,existing.id))));
  if(replacing){
   changeSignature=[block,existing?.pausedByCompany,s.money>=price,captainCandidates(s)[0]?.id].join('|');
   if(!block)content.append(node('p','The current captain leaves only when you confirm a replacement. Installed parts stay on the vessel.','catalog-caption'));
  }
  const grid=node('div',undefined,'catalog-grid');
  for(const offer of captainCandidates(s)){
   const card=node('article',undefined,'catalog-card'),style=captainStyle({captain:offer});
   card.append(node('div',style.label,'eyebrow'),node('h3',offer.name),node('p',style.detail),node('p',captainRanks(offer.skills),'catalog-spec'),
    node('strong',kr(price),'catalog-price'),button(buy?'BUY & HIRE CAPTAIN':replacing?'CONFIRM REPLACEMENT':'HIRE CAPTAIN',()=>{
     if(buy){completeAcquisition(s,buy,target.mode,offer.id);return;}
     const result=(replacing?replaceFleetCaptain:hireFleetCaptain)(s,target.vesselId,offer.id);if(result.ok)recruitment=null;apply(result);
    },!!block||s.money<price));
   grid.append(card);
  }
  content.append(grid);
 }
 function renderReassignment(s){
  const from=s.career.fleet.find(b=>b.id===staffFrom),reason=captainManagementBlock(s,from);
  content.append(button('← BACK TO FLEET',()=>{staffFrom=null;render();}));
  if(!from?.captain||reason){content.append(node('p',reason||'Vessel unavailable.','shop-warning'));return;}
  content.append(node('h3','Reassign '+from.captain.name),node('p','Both vessels must be in the same harbor. Choosing an occupied vessel swaps captains. Personal skills and pending training follow their captain.','catalog-caption'));
  const grid=node('div',undefined,'catalog-grid');
  for(const b of [...s.career.fleet,...s.career.storedBoats]){
   if(b.id===from.id)continue;
   const card=node('article',undefined,'catalog-card'),blocked=captainManagementBlock(s,b);
   card.append(node('h3',boatById(b.boat).name),node('p',b.captain?.name||'No hired captain'));
   if(blocked)card.append(node('small',blocked));
   card.append(button(b.captain?'SWAP CAPTAINS':'MOVE CAPTAIN',()=>{
    const result=transferFleetCaptain(s,from.id,b.id);if(result.ok)staffFrom=null;apply(result);
   },!!blocked));grid.append(card);
  }
  if(!grid.childElementCount)content.append(node('p','No other owned vessels.'));
  content.append(grid);
 }
 function renderOrders(s,b,inPort){
  const list=(b.upgradeOrders||[]).map(fleetUpgradeItem).filter(Boolean);
  if(!list.length)return null;
  const section=node('section',undefined,'fleet-upgrade');
  section.append(node('h4','QUEUED UPGRADES'),node('p',`Queued total: ${kr(list.reduce((sum,item)=>sum+item.price,0))}`));
  const rows=node('ul',undefined,'fleet-order-list');
  for(const item of list){
   const row=node('li'),cancel=button('CANCEL ORDER',()=>apply(cancelFleetUpgrade(s,b.id,item.id)));
   cancel.setAttribute('aria-label','Cancel order: '+item.name);
   const stage=!inPort?'Next harbor visit':s.money<item.price?'Waiting for funds':'Pending harbor purchase';
   row.append(node('span',`${item.name} · ${kr(item.price)} · ${stage}`),cancel);
   rows.append(row);
  }
  section.append(rows);
  return section;
 }
 function renderFleetCatalog(s,b){
  const back=button('← BACK TO FLEET',()=>{
   fleetTarget=null;search.value='';groups();status.textContent='';render();
   [...content.querySelectorAll('[data-fleet-upgrade]')].find(el=>el.dataset.fleetUpgrade===b.id)?.focus();
  });
  back.className='fleet-orders-back';
  const tabs=node('div',undefined,'fleet-order-tabs');
  tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Vessel upgrade categories');
  for(const [key,label] of [['parts','BOAT PARTS'],['skills','SKILLS']]){
   const toggle=button(label,()=>changeFleetCatalog(key));toggle.setAttribute('aria-pressed',String(key===fleetCategory));
   toggle.dataset.fleetCategory=key;tabs.append(toggle);
  }
  content.append(back,node('p','Order now and pay when this vessel is in harbor. Unfunded orders stay queued; cancel any unbilled order.','catalog-caption'),
   node('p','Boat parts stay with the hull. Personal training follows its captain, and company-wide training still counts.','catalog-caption'),tabs);
  content.append(node('p','Bonuses show the total at that rank, compared with rank 0.','catalog-caption'));
  const orders=renderOrders(s,b,fleetUpgradePort(b));if(orders)content.append(orders);
  const installed={skills:s.career.skills,vesselSkills:b.skills},parts=b.parts||{},plan=fleetOrderPlans(s,b);
  const items=fleetCategory==='skills'?SKILLS:PARTS,query=search.value.trim().toLowerCase();
  const nextPerSystem=items.map(raw=>fleetUpgradeItem(raw.id)).filter(item=>{
   const next=vesselUpgradeRank(plan.career,plan.parts,item)+1;
   return item.rank===(next>item.maxRank?item.maxRank:next)&&(!group.value||item.group===group.value)&&
    `${item.name} ${item.description} ${item.group} ${translateText(item.name)} ${item.descriptionSv||translateText(item.description)} ${translateText(item.group)}`.toLowerCase().includes(query);
  });
  const grid=node('div',undefined,'catalog-grid');
  for(const item of nextPerSystem){
   const card=node('article',undefined,'catalog-card'),current=vesselUpgradeRank(installed,parts,item);
   const reason=fleetOrderBlock(s,b,item,plan),owned=current>=item.rank;
   card.append(node('div',`${item.group} · RANK ${item.rank} / ${item.maxRank}`,'eyebrow'),node('h3',item.name),benefitLine(item),node('small',`Current rank: ${current} / ${item.maxRank}`));
   if(['salmon','net','nets'].includes(item.key)&&b.fishing!=='salmon'&&boatById(b.boat).salmon)card.append(node('small','Only used when this vessel fishes for salmon.'));
   if(reason&&!owned)card.append(node('small',reason));
   const inPort=fleetUpgradePort(b)&&s.money>=item.price;
   const action=button(owned?'OWNED':reason==='Already queued.'?'QUEUED':(inPort?'BUY IN HARBOR · ':'QUEUE PURCHASE · ')+kr(item.price),()=>{
    apply(queueFleetUpgrade(s,b.id,item.id));
    const next=[...content.querySelectorAll('[data-upgrade-key]')].find(el=>el.dataset.upgradeKey===item.key&&!el.disabled);
    (next||content.querySelector('.fleet-orders-back'))?.focus({preventScroll:true});
   },!!reason);
   action.dataset.upgradeKey=item.key;card.append(action);grid.append(card);
  }
  content.append(grid);
  if(!nextPerSystem.length)content.append(node('p','No matching items. Try another search.'));
 }
 function renderHarborhandOffer(s,b,card){
  const q=harborhandFleetOffer(s,b.id,conditions(s));
  if(!q?.key)return;
  const panel=node('section',undefined,'fleet-upgrade');
  const action=button('APPROVE TEMPORARY REPAIR · '+kr(q.cost),
   ()=>apply(useHarborhand(getState(),b.id,conditions(getState()),q.key,q.cost)),
   !!q.reason||s.money<q.cost);
  action.dataset.harborhandRepair=b.id;
  panel.append(node('h4','HARBORHAND REPAIR · '+STORM_SYSTEMS[q.key].name),
   node('p',q.reason||'Temporary repair only. Permanent repair requires port service.'),action);
  card.append(panel);
 }
 function renderFleet(s){readFleetMessages(s);
 content.append(button('REFRESH FLEET STATUS',()=>render()));
 content.append(node('p','YOU ARE IN COMMAND · '+vesselStats(s).name,'catalog-caption'));
 if(isHarborhand(vesselStats(s)))content.append(node('p','Bring Harborhand alongside an owned vessel in calm water, then approve repair parts below.','catalog-caption'));
 if(s.fleetCommand){const orders=renderOrders(s,s.fleetCommand,!!s.moored);if(orders)content.append(orders);}
 if(s.career.storedBoats.length)content.append(node('h3','Stored vessels'));
 for(const vessel of s.career.storedBoats){
  const card=node('article',undefined,'fleet-card');
  card.append(node('h3',boatById(vessel.boat).name),
   button('TAKE COMMAND',()=>apply(switchOwnedBoat(s,vessel.id)),!shopReady(s)||!s.moored),
   button('RECRUIT CAPTAIN',()=>{recruitment={vesselId:vessel.id};render();},!!captainManagementBlock(s,vessel)));
  content.append(card);
 }content.append(node('p','Captains fish while your game is running. Recall a vessel to change its captain in harbor. Crew take a share of operating profit. Routine spending still needs your approval.','catalog-caption'));if(!s.career.fleet.length)content.append(node('p','No hired vessels yet. Buy a new boat and choose “Hire a captain” to retain your old hull.'));for(const b of s.career.fleet){const stats=fleetStats(s,b),card=node('article',undefined,'fleet-card');card.style.borderLeftColor=b.color;const head=node('div',undefined,'fleet-head');head.append(node('h3',b.name),b.salePending?node('span','RETURNING FOR SALE'):button('SELL VESSEL',()=>{saleConfirm=b.id;render();}));if(!b.salePending){
 renderHarborhandOffer(s,b,card);
 const blocked=commandBlock()||fleetCommandBlock(s,b);
 const take=button('TAKE COMMAND',()=>{
  const reason=commandBlock();if(reason){setStatus(reason);return;}
  const r=takeFleetCommand(s,b.id);if(!r.ok){apply(r);return;}
  saleConfirm=null;onChange('fleet-command',r);dialog.close();
 },!!blocked);
 const upgrade=button('UPGRADE',()=>{
  fleetTarget=b.id;saleConfirm=null;status.textContent='';changeFleetCatalog('parts');
 });
 upgrade.dataset.fleetUpgrade=b.id;
 upgrade.setAttribute('aria-label','Upgrade vessel: '+b.name);
 head.append(take,upgrade);if(blocked)card.append(node('small',blocked));
 const staffBlock=captainManagementBlock(s,b),staff=node('section',undefined,'fleet-upgrade');
 if(b.captain){
  const style=captainStyle(b),ranks=captainRanks(b.skills);
  staff.append(node('h4',b.captain.name+' · '+style.label),node('p',style.detail));
  if(ranks)staff.append(node('small',ranks));
  staff.append(button('CHANGE CAPTAIN',()=>{
   recruitment={vesselId:b.id,replace:true};dismissConfirm=null;status.textContent='';render();
   content.querySelector('button')?.focus({preventScroll:true});
  }));
  if(staffBlock){
   staff.append(node('p',b.pausedByCompany?'Returning with gear and catch. Refresh fleet status when aboard.':staffBlock),
    button(b.pausedByCompany?'RESUME FISHING':'RECALL TO HARBOR',()=>apply(b.pausedByCompany?releaseFleetCaptain(s,b.id):recallFleetCaptain(s,b.id))));
  }else{
   staff.append(button('REASSIGN CAPTAIN',()=>{staffFrom=b.id;render();}),
    button('DISMISS CAPTAIN',()=>{dismissConfirm=b.id;render();}));
   if(b.pausedByCompany)staff.append(button('RESUME FISHING',()=>apply(releaseFleetCaptain(s,b.id))));
  }
  if(dismissConfirm===b.id&&!staffBlock)staff.append(node('p',`${b.captain.name} will leave the company with their training. The vessel and its installed parts stay in port.`,'shop-warning'),
   button('CONFIRM DISMISSAL',()=>{dismissConfirm=null;apply(dismissFleetCaptain(s,b.id));}),button('CANCEL',()=>{dismissConfirm=null;render();}));
 }else{
  staff.append(node('h4','NO HIRED CAPTAIN'),node('p','This vessel is unavailable for fishing until it has a skipper.'),
   button('RECRUIT CAPTAIN',()=>{recruitment={vesselId:b.id};render();},!!staffBlock));
 }
 card.append(staff);
 }card.prepend(head);card.append(node('p',`${isHarborhand(stats)&&!b.salePending?'SUPPORT STANDBY':b.phase.toUpperCase()} · ${b.pots.length} pots at sea · ${b.cargo} kg crab / ${b.salmon} kg salmon · Fuel ${Math.round(b.fuel)} / ${stats.tank} ${stats.powertrain==='electric'?'kWh':'L'} · Hull ${Math.round(b.hull)}%`),node('p',`${b.trips} landings · Total operating profit ${kr(b.earnings)} · Crew share ${(stats.crewShare*100).toFixed(0)}%`));const auto=node('label',undefined,'fleet-service-auto'),check=node('input');check.type='checkbox';check.checked=!!b.autoService;check.disabled=!!b.salePending||b.captain===null||isHarborhand(stats);check.onchange=()=>apply(toggleFleetService(s,b.id));auto.append(check,node('span','Auto-approve fuel / charging, hull repairs and bait. Upgrades always require approval.'));card.append(auto);const orders=renderOrders(s,b,fleetUpgradePort(b));if(orders)card.append(orders);if(b.groundName)card.append(node('p','FISHING AREA · '+b.groundName));if(saleConfirm===b.id&&!b.salePending){const sale=node('div',undefined,'fleet-sale-confirm');sale.append(node('p',`Sale proceeds: ${kr(fleetSaleValue(s,b))}. At sea, the captain retrieves gear, returns and unloads first. Any prepaid uninstalled upgrade is refunded. The vessel then leaves your fleet.`),button('CONFIRM SALE',()=>{saleConfirm=null;apply(sellFleetVessel(s,b.id));}),button('CANCEL',()=>{saleConfirm=null;render();}));card.append(sale);}if(b.upgradeRequest){const item=PARTS.find(p=>p.id===b.upgradeRequest.itemId),approved=b.upgradeRequest.status==='approved',upgrade=node('div',undefined,'fleet-upgrade');if(item){upgrade.append(node('h4','UPGRADE REQUEST · '+item.name),benefitLine(item),node('p',approved?'APPROVED · Installation at next harbor visit.':kr(item.price)+' · Separate from trip supplies.'));if(!approved)upgrade.append(button('APPROVE UPGRADE · '+kr(item.price),()=>apply(answerFleetUpgrade(s,b.id,true)),s.money<item.price),button('DECLINE UPGRADE',()=>apply(answerFleetUpgrade(s,b.id,false))));card.append(upgrade);}}if(b.lastLanding)card.append(node('small',`Last trip: gross ${kr(b.lastLanding.gross)}, expenses ${kr(b.lastLanding.expenses)}, crew ${kr(b.lastLanding.crew)}, loan repayment ${kr(b.lastLanding.repaid)}.`));if(b.request){const r=b.request;card.append(node('p',`CAPTAIN REQUEST · ${r.status.toUpperCase()}: ${kr(r.cost)} · ${Math.round(r.fuel)} ${stats.powertrain==='electric'?'kWh charge':'L diesel'}, ${Math.round(r.repair)}% hull repair, ${kr(r.bait)} supplies.`,'shop-warning'),button('APPROVE · '+kr(r.cost),()=>apply(answerCaptain(s,b.id,true)),s.money<r.cost),button('DECLINE / HOLD IN PORT',()=>apply(answerCaptain(s,b.id,false)),r.status==='declined'));}content.append(card);}}
 function renderCollection(s){
 const sextants=s.voyageRelics?.abyssalSextant||0;
 if(sextants){
  const card=node('article',undefined,'catalog-card rare-card');card.dataset.found='true';
  card.append(node('div',getLanguage()==='sv'?'RELik FRÅN HAVSBOTTEN'.toUpperCase():'SEABED RELIC','eyebrow'),
   node('h3',getLanguage()==='sv'?'Djuphavssextant i mässing':'Abyssal Brass Sextant'),
   node('p',getLanguage()==='sv'?'Hittad av dykarteamet under ett sällsynt hamnkontrakt.':'Recovered by the dive team during a rare harbor voyage.'),
   node('p',(getLanguage()==='sv'?'I samlingen: ':'In collection: ')+sextants));content.append(card);
 }

 content.append(node('h3','Special catch collection'),node('p',`${RARE_CATCHES.length} fictional collector variants. Each type has the listed chance per successfully retrieved pot (crab) or net (salmon). At most one special specimen per retrieval. No skill increases these odds.`,'catalog-caption'),node('p',`${rareCount(s)} aboard · Bonus on landing ${kr(rareValue(s))}. Discoveries remain in your collection after sale. Fleet finds count too; their bonus follows normal crew shares and loan repayment.`));
 const grid=node('div',undefined,'catalog-grid');for(const r of RARE_CATCHES){const found=s.career.rareCollection?.[r.id]||0,card=node('article',undefined,'catalog-card rare-card');card.dataset.found=String(found>0);card.append(node('div',`${r.species.toUpperCase()} · ${r.tier.toUpperCase()}`,'eyebrow'),node('h3',r.name),node('p',r.description),node('strong',`BONUS ${kr(r.value)}`,'catalog-price'),node('p',`1 in ${r.odds.toLocaleString('en-US')} per ${r.species==='crab'?'pot':'net'}`),node('p',`Discovered ${found} · Aboard ${s.rareHold?.[r.id]||0}`));grid.append(card);}content.append(grid);
 }
 function renderFinance(s){const section=node('section',undefined,'finance');section.append(node('p','All amounts are shown in US dollars.'),node('h3','Working capital'),node('p',`Outstanding debt ${kr(s.career.debt)}. Borrowed ${kr(s.career.borrowed)}; repaid ${kr(s.career.repaid)}. Credit ceiling ${kr(creditLimit(s))}.`),node('p','Each loan adds a fixed 10% fee. Automatically repay 15% of player/fleet landing receipts until the balance reaches zero. No daily interest. Emergency borrowing is available at sea.'));
 const label=node('label','Loan amount ($)'),input=node('input');input.type='number';input.min='100';input.step='100';input.value='1000';input.id='loan-amount';label.htmlFor=input.id;section.append(label,input,button('TAKE LOAN',()=>apply(takeLoan(s,toInternalMoney(Number(input.value))))));
 section.append(node('h3','Take your season to your webserver'),node('p','Saves belong to this browser and website address. Export before changing domain or computer; import on the new site. Import replaces the current season.'));
 section.append(button('EXPORT SAVED SEASON',()=>{onChange('export');setStatus('Season downloaded.');}));const file=node('input');file.type='file';file.accept='.json,application/json';file.id='import-season';const fileLabel=node('label','Choose a saved season (.json)');fileLabel.htmlFor=file.id;let pending=null;const confirm=button('REPLACE SEASON WITH SELECTED FILE',()=>{if(pending)onChange('import',pending);},true);file.onchange=async()=>{pending=null;confirm.disabled=true;const f=file.files?.[0];if(!f)return;if(f.size>2000000){setStatus('Save file is too large.');return;}try{pending=JSON.parse(await f.text());confirm.disabled=false;setStatus('File selected. Click Replace to import.');}catch{setStatus('Invalid JSON file.');}};section.append(fileLabel,file,confirm);content.append(section);}
 return {open,render,updateCaptainChange(){
  if(!dialog.open||!recruitment?.replace)return;
  const s=getState(),b=s.career.fleet.find(v=>v.id===recruitment.vesselId);
  const next=[captainManagementBlock(s,b),b?.pausedByCompany,s.money>=CAPTAIN_FEE,captainCandidates(s)[0]?.id].join('|');
  if(next!==changeSignature){changeSignature=next;render();}
 },isOpen:()=>dialog.open,refresh(){if(dialog.open)render();},status(message){status.textContent=message;localizeTree(dialog);}};
}

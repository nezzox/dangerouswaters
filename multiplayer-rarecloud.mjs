// RareCloud room state; fast human vessel positions can travel peer-to-peer.
import {rivalGear} from './rival.mjs?v=0.18.136';
import {createHeraldInbox} from './herald.mjs?v=0.18.138';
import {positionInterval,vesselPosition} from './multiplayer-pacing.mjs?v=0.18.132';
import {readRepellentTarget,acceptRemoteRepellent,acceptSharedRivalRepellent} from './repellent.mjs?v=0.18.134';

const unpack=(sample,member,sentAt)=>Array.isArray(sample)&&sample.length===3&&sample.every(Number.isFinite)?
 {...member,x:sample[0],y:sample[1],heading:sample[2],positionSample:sample,sentAt}:member;
const rivalSample=data=>Array.isArray(data)&&data.length===3&&data.every(Number.isFinite)&&data[0]>=0&&data[0]<=1e8&&Math.abs(data[1])<=300&&Math.abs(data[2])<=300;
const validOpg=m=>m&&typeof m.id==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(m.id)&&
 (m.pose===null||Array.isArray(m.pose)&&m.pose.length===3&&m.pose.every(Number.isFinite)&&
 Math.abs(m.pose[0])<=4e6&&Math.abs(m.pose[1])<=4e6&&Math.abs(m.pose[2])<=2*Math.PI);
function updateOpgTrack(r,packet,now){
 if(packet!==null&&!validOpg(packet))return;
 const prev=r.opg;
 if(!packet||prev?.id!==packet.id){
  r.opgTrack=null;r.opgSent=false;
 }
 r.opg=packet;r.opgLast=now;
 if(!packet?.pose)return;
 const from=opgPoseAt(r.opgTrack,now)??packet.pose;
 r.opgTrack={from,to:packet.pose,at:now};
}
function opgPoseAt(track,now){
 if(!track)return null;
 const {from,to,at}=track,t=Math.max(0,Math.min(1,(now-at)/470));
 return [from[0]+(to[0]-from[0])*t,from[1]+(to[1]-from[1])*t,
  from[2]+Math.atan2(Math.sin(to[2]-from[2]),Math.cos(to[2]-from[2]))*t];
}
const theftKey=key=>typeof key==='string'&&key.length<=100;
const pots=entries=>Object.entries(entries||{}).flatMap(([id,p])=>Array.isArray(p)&&p.every(Number.isFinite)?[{id:Number(id),x:p[0],y:p[1]}]:[]);
const encodePots=items=>Object.fromEntries(items.map(({id,x,y})=>[id,[x,y]]));
function metadata(p,state,sharedRival){
 const {name,boat,lights,x,y,heading,hour,landed,earned}=p;
 return {name,boat,lights,x,y,heading,hour,landed,earned,pots:encodePots(p.pots),...(sharedRival&&{rivalPots:rivalGear(state)}),
  fleet:Object.fromEntries(p.fleet.map(b=>[b.id,{...b,pots:encodePots(b.pots)}]))};
}
const voyageId=id=>typeof id==='string'&&/^voyage-(0|[1-9][0-9]{0,10})$/.test(id);
const voyageKinds=['influencer','auction','dive','radio','post','ghost','tag','lift','sound','last-voyage','quiet-tow','cold-cargo','black-box','handoff','documentary'];
const voyageReason=new Set(['taken','active','unavailable']);
const voyageHour=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1e12+1000;
function voyageFact(item){
 if(!item||!voyageId(item.id)||!Number.isSafeInteger(item.cycle)||item.cycle!==Number(item.id.slice(7))||
  !voyageKinds.includes(item.kind))return null;
 const {id,kind,cycle}=item;
 return {id,kind,cycle};
}
function voyageReceipt(item){
 const base=voyageFact(item);
 if(!base||!voyageHour(item.claimedAt)||!voyageHour(item.expiresAt)||item.expiresAt<=item.claimedAt)return null;
 return Object.freeze({...base,claimedAt:item.claimedAt,expiresAt:item.expiresAt});
}
function offeredVoyageKind(cycle){
 return voyageKinds[(Math.floor(cycle/3)*2+(cycle%3===2?1:0))%voyageKinds.length];
}
function voyageBoard(data){
 if(!data||(data.hour!==null&&!voyageHour(data.hour)))return null;
 let offer=null;
 if(data.offer!==null){
  const item=data.offer,base=voyageFact(item);
  if(!base||!voyageHour(item.closesAt)||typeof item.claimed!=='boolean'||typeof item.claimedBySelf!=='boolean'||
    (!item.claimed&&item.kind!==offeredVoyageKind(base.cycle)))return null;
  offer=Object.freeze({...base,closesAt:item.closesAt,claimed:item.claimed,claimedBySelf:item.claimedBySelf});
 }
 const active=data.active===null?null:voyageReceipt(data.active);
 if(data.active!==null&&!active)return null;
 return Object.freeze({hour:data.hour,offer,active});
}
function signal(data){return data?.description?.type==='offer'||data?.description?.type==='answer'||!!data?.candidate;}

export function createRareCloudMultiplayer(presence,{url,key,Socket=globalThis.WebSocket,Peer=globalThis.RTCPeerConnection,getLegacyToken,getCredential=s=>s.playerToken}={}){
 let room=null,epoch=0,opening=null,status='offline',peers=[],retryAt=0;
 function send(r,type,data,to){
  if(room!==r||r.ws.readyState!==1||r.ws.bufferedAmount>256*1024)return false;
  try{r.ws.send(JSON.stringify({type,...(data!==undefined&&{data}),...(to&&{to})}));return true;}
  catch{return false;}
 }
 function peerClose(r,id){const link=r.links.get(id);r.links.delete(id);link?.channel?.close();link?.repellent?.close();link?.pc.close();}
 const repellentChannel='repellent-v1';
 const requestId=id=>typeof id==='string'&&/^[a-z0-9-]{8,50}$/.test(id);
 function repelSend(link,payload){
  const dc=link?.repellent;
  if(dc?.readyState!=='open'||dc.bufferedAmount>4096)return false;
  try{dc.send(JSON.stringify(payload));return true;}catch{return false;}
 }
 function bindRepellent(r,id,link,dc){
  link.repellent=dc;link.repelReplies=new Map();link.lastRepellentPacket=-Infinity;link.lastRepellentSuccess=-Infinity;
  dc.onmessage=ev=>{
   if(room!==r||status!=='online'||r.links.get(id)!==link||typeof ev.data!=='string'||ev.data.length>1024)return;
   let m;try{m=JSON.parse(ev.data);}catch{return;}
   if(m?.type==='repellent-result'&&requestId(m.id)&&typeof m.ok==='boolean'){
    const q=r.repellentRequests.get(m.id);
    if(q?.peer===id){r.repellentRequests.delete(m.id);clearTimeout(q.timer);q.resolve(m.ok);}
    return;
   }
   const now=performance.now(),sample=link.lastReceived;
   if(now-link.lastRepellentPacket<150||!sample||now-sample.at>2600)return;
   link.lastRepellentPacket=now;
   const [x,y]=Array.isArray(sample.data?.boat)?sample.data.boat:[];
   if(m?.type==='repellent-rival'){acceptSharedRivalRepellent(r.state,m.target,{x,y});return;}
   if(m?.type!=='repellent-request'||!requestId(m.id))return;
   let ok=link.repelReplies.get(m.id);
   if(ok===undefined){
    const target=readRepellentTarget(m.target);
    // Peer matchmaking already binds the action to this connected captain.
    // Use their recent vessel position, never a position asserted by an action.
    ok=!!target&&r.state.hour-link.lastRepellentSuccess>=.45&&acceptRemoteRepellent(r.state,target,{x,y});
    if(ok)link.lastRepellentSuccess=r.state.hour;
    link.repelReplies.set(m.id,ok);
    if(link.repelReplies.size>24)link.repelReplies.delete(link.repelReplies.keys().next().value);
   }
   repelSend(link,{type:'repellent-result',id:m.id,ok});
  };
 }
 function readyToRepel(r,id){
  const link=r?.links.get(id),sample=link?.lastReceived;
  return status==='online'&&link?.repellent?.readyState==='open'&&!!sample&&performance.now()-sample.at<2400;
 }
 function refresh(r){
  if(room!==r)return;
  peers=[...r.members.entries()].filter(([id])=>id!==r.id).map(([id,m])=>{
   const last=r.links.get(id)?.lastReceived,direct=last&&performance.now()-last.at<2300?last.data:null;
   const pp=direct||r.positions.get(id)||{};
   return unpack(pp.boat,{...m,id,hour:Number.isFinite(direct?.hour)?direct.hour:m.hour,transport:direct?'p2p':'relay',
    pots:pots(m.pots),fleet:Object.entries(m.fleet||{}).map(([k,b])=>unpack(pp.fleet?.[k],
     {...b,transport:direct?'p2p':'relay',pots:pots(b.pots)},direct?.sentAt))},direct?.sentAt);
  });
 }
 function open(r,id){
  if(!Peer||id===r.id||r.links.has(id))return;
  const pc=new Peer({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
  const link={pc,lastSent:0,candidates:[],queue:Promise.resolve()};r.links.set(id,link);
  const bind=dc=>{link.channel=dc;dc.onmessage=ev=>{
   if(typeof ev.data!=='string'||ev.data.length>16000)return;
   try{const data=JSON.parse(ev.data);if(!data.boat||Number.isFinite(link.lastReceived?.data.sentAt)&&data.sentAt<=link.lastReceived.data.sentAt)return;
    link.lastReceived={at:performance.now(),data};
    // Old clients ignore this optional bit. Do not send a new channel to an old
    // client: their legacy handler assumes every channel carries vessel poses.
    if(data.repellent==='v1'&&r.id<id&&!link.repellent)bindRepellent(r,id,link,pc.createDataChannel(repellentChannel,{ordered:true}));
    refresh(r);}catch{}
  };};
  pc.ondatachannel=e=>e.channel.label===repellentChannel?bindRepellent(r,id,link,e.channel):e.channel.label==='positions'?bind(e.channel):e.channel.close();
  pc.onicecandidate=e=>{if(e.candidate)send(r,'signal',{candidate:e.candidate.toJSON()},id);};
  if(r.id<id){bind(pc.createDataChannel('positions',{ordered:false,maxRetransmits:0}));
   void pc.createOffer().then(offer=>pc.setLocalDescription(offer)).then(()=>send(r,'signal',{description:pc.localDescription.toJSON()},id)).catch(()=>{});}
 }
 function receiveSignal(r,id,data){
  if(!signal(data)||!r.members.has(id))return;
  try{open(r,id);}catch{}
  const link=r.links.get(id);
  if(!link)return;
  const {pc}=link;
  link.queue=link.queue.then(async()=>{
   if(pc.signalingState==='closed')return;
   if(data.description){
    await pc.setRemoteDescription(data.description);
    for(const c of link.candidates.splice(0))await pc.addIceCandidate(c);
    if(data.description.type==='offer'){await pc.setLocalDescription(await pc.createAnswer());
     send(r,'signal',{description:pc.localDescription.toJSON()},id);}
   }else if(pc.remoteDescription)await pc.addIceCandidate(data.candidate);
   else if(link.candidates.length<100)link.candidates.push(data.candidate);
  }).catch(()=>{});
 }
 function settleVoyage(r,outcome){
  const q=r.voyageRequest;
  if(!q)return;
  r.voyageRequest=null;clearTimeout(q.timer);q.resolve(Object.freeze(outcome));
 }
 function voyageCommand(operation,id){
  const r=room;
  if(status!=='online'||!r)return Promise.resolve({ok:false,reason:'offline'});
  if(!r.voyageEnabled)return Promise.resolve({ok:false,reason:'unsupported'});
  if(!voyageId(id))return Promise.resolve({ok:false,reason:'unavailable'});
  if(r.voyageRequest)return Promise.resolve({ok:false,reason:'busy'});
  const request=crypto.randomUUID();
  return new Promise(resolve=>{
   const timer=setTimeout(()=>settleVoyage(r,{ok:false,reason:'timeout'}),4000);
   r.voyageRequest={request,operation,id,timer,resolve};
   if(!send(r,operation,{id,request}))settleVoyage(r,{ok:false,reason:'offline'});
  });
 }
 function dispose(r){
  if(!r)return;
  settleVoyage(r,{ok:false,reason:'offline'});
  for(const id of r.links.keys())peerClose(r,id);
  for(const request of r.requests.values()){clearTimeout(request.timer);request.reject(Error('offline'));}
  r.requests.clear();
  for(const request of r.repellentRequests.values()){clearTimeout(request.timer);request.resolve(false);}
  r.repellentRequests.clear();
  clearTimeout(r.timeout);
  try{r.ws.close();}catch{}
 }
 function reset(){epoch++;const old=room;room=null;opening=null;status='offline';peers=[];dispose(old);}
 function request(r,id,operation,data,to){
  return new Promise((resolve,reject)=>{
   if(!send(r,operation,data,to)){reject(Error('offline'));return;}
   const timer=setTimeout(()=>{r.requests.delete(id);reject(Error('timeout'));},4000);
   r.requests.set(id,{resolve,reject,timer});
  });
 }
 function settle(r,id,ok){
  const q=r.requests.get(id);if(!q)return;
  r.requests.delete(id);clearTimeout(q.timer);
  if(ok)q.resolve();else q.reject(Error('rejected'));
 }
 function sync(state,create=false){
  if(status==='online'&&room?.code===state.worldId)return Promise.resolve(true);
  if(opening&&room?.code===state.worldId)return opening;
  const credential=getCredential(state);
  if(!url||!Socket||!credential)return Promise.resolve(false);
  reset();
  const generation=epoch,ws=new Socket(url);
  const r={ws,state,code:state.worldId,id:null,host:null,members:new Map(),positions:new Map(),links:new Map(),requests:new Map(),repellentRequests:new Map(),
   radio:new Map(),herald:createHeraldInbox(),lastMeta:-Infinity,lastPos:-Infinity,berth:null,reservation:null,
   lastLanding:null,heraldOut:[],lastHerald:-Infinity,rival:null,thefts:[]};
  room=r;status='connecting';
  opening=new Promise(resolve=>{
   r.timeout=setTimeout(()=>{if(room===r)reset();resolve(false);},18000);
   ws.onopen=()=>{if(room===r)ws.send(JSON.stringify({type:'join',room:r.code,token:credential,create,market:true,rival:2,opg:1,voyages:1,globalPlayers:1,...(key&&{key})}));};
   ws.onclose=()=>{if(room===r){room=null;opening=null;if(status!=='not-found')status='offline';peers=[];dispose(r);}if(!r.following)resolve(false);};
   ws.onmessage=ev=>{
    if(epoch!==generation||room!==r||typeof ev.data!=='string'||ev.data.length>13_000_000)return;
    let m;try{m=JSON.parse(ev.data);}catch{return;}
    if(m.type==='unavailable'||m.type==='claim-denied'){
     const visitor=m.type==='claim-denied'&&create;
     r.following=visitor;reset();
     if(visitor){void sync(state,false).then(resolve,()=>resolve(false));return;}
     status='not-found';resolve(false);return;
    }
    if(m.type==='claim-required'){
     Promise.resolve().then(()=>getLegacyToken?.()).then(legacyToken=>{if(room===r&&ws.readyState===1)ws.send(JSON.stringify({type:'claim',legacyToken}));})
      .catch(()=>{if(room===r)ws.close();});
     return;
    }
    if(m.type==='joined'&&!r.id){
     r.id=m.id;r.host=m.host;if(Number.isFinite(m.marketHour))r.marketHour=m.marketHour;r.members=new Map(Object.entries(m.members));r.positions=new Map(Object.entries(m.positions));
     r.voyageEnabled=m.voyageVersion===1;
     if(r.voyageEnabled)r.voyageBoard=voyageBoard(m.voyageBoard);
     r.opgEnabled=m.opgVersion===1;if(r.opgEnabled)updateOpgTrack(r,m.opg,performance.now());
     if(rivalSample(m.rival)){r.rival=m.rival;r.thefts=Array.isArray(m.thefts)?m.thefts.filter(theftKey).slice(0,128):[];}
     if(!send(r,'member',metadata(presence(state),state,r.rival))){reset();resolve(false);}
     return;
    }
    if(m.type==='global-players'){
     if(status==='online'&&Number.isSafeInteger(m.count)&&m.count>0&&m.count<=64){
      r.globalPlayers=m.count;r.globalPlayersAt=performance.now();
     }
     return;
    }
    if(m.type==='voyage-board'&&r.voyageEnabled){
     const board=voyageBoard(m.data);
     if(board)r.voyageBoard=board;
     return;
    }
    if(m.type==='voyage-result'&&r.voyageEnabled){
     const q=r.voyageRequest;
     if(!q||q.request!==m.request)return;
     if(m.ok===true&&q.operation==='voyage-complete')settleVoyage(r,{ok:true});
     else if(m.ok===true){
      const active=voyageReceipt(m.active);
      if(active?.id===q.id)settleVoyage(r,{ok:true,active});
     }else if(m.ok===false&&voyageReason.has(m.reason))settleVoyage(r,{ok:false,reason:m.reason});
     return;
    }
    if(m.type==='opg'&&r.opgEnabled){updateOpgTrack(r,m.data,performance.now());return;}
    if(m.type==='rival'&&rivalSample(m.data)){if(!r.rival||m.data[0]>=r.rival[0])r.rival=m.data;return;}
    if(m.type==='rival-theft'&&r.rival&&theftKey(m.data)){if(r.thefts.length>=128)r.thefts.shift();r.thefts.push(m.data);return;}
    if(m.type==='market'&&Number.isFinite(m.hour)){r.marketHour=Math.max(r.marketHour??0,m.hour);return;}
    if(m.type==='member'){
     r.members.set(m.id,m.data);
     if(m.id===r.id&&status!=='online'){clearTimeout(r.timeout);status='online';opening=null;resolve(true);}
     try{open(r,m.id);for(const id of r.members.keys())open(r,id);}catch{}
    }else if(m.type==='host')r.host=m.id;
    else if(m.type==='position')r.positions.set(m.id,m.data);
    else if(m.type==='signal')receiveSignal(r,m.id,m.data);
    else if(m.type==='left'){r.members.delete(m.id);r.positions.delete(m.id);peerClose(r,m.id);}
    else if(m.type==='radio')r.radio.set(m.data.sender,m.data);
    else if(m.type==='radio-sent')settle(r,m.id,true);
    else if(m.type==='dismissed')settle(r,m.id,m.ok);
    else if(m.type==='herald')r.herald.offer(m.data);
    else if(m.type==='berth'&&r.reservation?.key===m.data){
     const {job,key:reserved,original}=r.reservation;r.reservation=null;
     if(m.ok){r.berth=reserved;if(state.deckJob===job&&job?.reservationPending)job.reservationPending=false;}
     else if(state.deckJob===job&&job?.reservationPending){
      r.berth=original;state.deckJob=null;state.speed=0;state.message='Berth occupied. Docking stopped; choose another berth.';
     }
    }
    refresh(r);
   };
  });
  return opening;
 }
 function syncOpg(r,state,now){
  if(!r.opgEnabled)return;
  const fresh=r.opg&&performance.now()-r.opgLast<7900;
  const owner=!!fresh&&r.opg.id===r.id;
  state.opgNet={room:r.code,owner,busy:!!fresh};
  if(state.opgRequest===r.code){
   if(peers.length&&!fresh)send(r,'opg-claim');
   delete state.opgRequest;
  }
  if(owner){
   const b=state.opgVessel;
   if(b?.room===r.code&&now-(r.opgLastSent??-Infinity)>=470){
    const pose=[b.x,b.y,Math.atan2(Math.sin(b.heading),Math.cos(b.heading))];
    if(send(r,'opg-pose',pose)){r.opgSent=true;r.opgLastSent=now;}
   }else if(!b&&r.opgSent){
    if(send(r,'opg-release'))r.opgSent=false;
   }
  }else if(fresh){
   const p=opgPoseAt(r.opgTrack,performance.now());
   if(p)state.opgObserved={name:'OPG Watchkeeper',x:p[0],y:p[1],heading:p[2]};
  }
 }
 function tick(state,now){
  state.opgNet=null;delete state.opgObserved;
  if(!room||room.code!==state.worldId){if(!opening&&now>=retryAt){retryAt=now+3000;void sync(state,state.worldId===state.ownWorldId);}return;}
  const r=room;
  if(status!=='online')return;
  r.state=state;syncOpg(r,state,now);
  const p=presence(state);
  const berth=p.berth?Math.round(p.berth.x/5)+'_'+Math.round(p.berth.y/5):null;
  if(berth!==r.berth&&!r.reservation&&send(r,'berth',berth)){
   r.reservation={key:berth,job:state.deckJob,original:r.berth,at:now};
  }else if(r.reservation&&now-r.reservation.at>5000){reset();return;}
  if(now-r.lastMeta>=(r.host===r.id?1000:1500)&&send(r,'member',metadata(p,state,r.rival)))r.lastMeta=now;
  let fallback=false,packet;
  const sample=()=>packet??={boat:vesselPosition(p),fleet:Object.fromEntries(p.fleet.map(b=>[b.id,vesselPosition(b)]))};
  for(const m of peers){
   const link=r.links.get(m.id);
   if(link?.channel?.readyState!=='open'){fallback=true;continue;}
   if(now-link.lastSent<positionInterval(Math.hypot(p.x-m.x,p.y-m.y))||link.channel.bufferedAmount>16000)continue;
   try{link.channel.send(JSON.stringify({...sample(),sentAt:performance.timeOrigin+now,hour:p.hour,repellent:'v1'}));link.lastSent=now;}
   catch{fallback=true;}
  }
  if(fallback&&now-r.lastPos>=600&&send(r,'position',sample()))r.lastPos=now;
  const landings=state.fleetLandings?.splice(0)||[];
  if(state.lastLanding&&r.lastLanding!==state.lastLanding){r.lastLanding=state.lastLanding;landings.unshift(r.lastLanding);}
  if(peers.length){
   for(const {worldId,...facts} of landings)if(worldId===r.code)r.heraldOut.push({...facts,id:facts.id??crypto.randomUUID()});
   if(r.heraldOut.length>16)r.heraldOut.splice(0,r.heraldOut.length-16);
   if(r.heraldOut.length&&now-r.lastHerald>=1700&&send(r,'herald',r.heraldOut[0])){r.heraldOut.shift();r.lastHerald=now;}
  }else r.heraldOut.length=0;
 }
 return {get peers(){return peers;},get status(){return status;},get marketHour(){return room?.marketHour;},get rival(){return room?.rival;},takeRivalThefts(){return status==='online'?room.thefts.splice(0):[];},get clockHost(){
   if(status!=='online'||!room)return null;
   const {id,host,members}=room,leader=Number.isFinite(members.get(host)?.hour)?host:[...members].filter(([,m])=>Number.isFinite(m.hour)).map(([uid])=>uid).sort()[0];
   return leader&&leader!==id?{id:leader,hour:members.get(leader)?.hour}:null;},
  get globalPlayers(){
   return status==='online'&&performance.now()-room.globalPlayersAt<25000?room.globalPlayers:null;
  },
  get voyageBoard(){
   const data=status==='online'?room?.voyageBoard:null;
   if(!data)return null;
   const hour=room.marketHour??data.hour;
   return hour===data.hour?data:Object.freeze({...data,hour});
  },
  claimVoyageContract(id){return voyageCommand('voyage-claim',id);},
  completeVoyageContract(id){return voyageCommand('voyage-complete',id);},
  get radioCalls(){return [...(room?.radio.values()||[])].filter(c=>Date.now()-c.sentAt<600000).sort((a,b)=>a.sentAt-b.sentAt);},
  nextHerald(){return status==='online'?room.herald.take():null;},
  canRepel(id){return readyToRepel(room,id);},
  async sendRepellent(peer,target){
   const r=room,wire=readRepellentTarget(target);
   if(!wire||!readyToRepel(r,peer)||r.repellentRequests.size>=1)return false;
   const id=crypto.randomUUID();
   return new Promise(resolve=>{
    const timer=setTimeout(()=>{r.repellentRequests.delete(id);resolve(false);},3800);
    r.repellentRequests.set(id,{peer,timer,resolve});
    if(!repelSend(r.links.get(peer),{type:'repellent-request',id,target:wire})){
     r.repellentRequests.delete(id);clearTimeout(timer);resolve(false);
    }
   });
  },
  shareRivalRepellent({trip,id,x,y,start}){
   if(status!=='online'||!room)return;
   for(const [peer,link] of room.links)if(readyToRepel(room,peer)){
    repelSend(link,{type:'repellent-rival',target:{trip,id,x,y,start}});
   }
  },
  async sendRadio(target,text){
   if(status!=='online'||!room.members.has(target)||target===room.id||typeof text!=='string'||!text.trim()||text.trim().length>280)throw Error('unavailable');
   const id=crypto.randomUUID();await request(room,id,'radio',{id,text:text.trim()},target);
  },
  async dismissRadio(c){
   if(status!=='online')return;
   const r=room;await request(r,c.id,'dismiss',c.id,c.sender);
   if(r.radio.get(c.sender)?.id===c.id)r.radio.delete(c.sender);
  },reset,sync,tick};
}

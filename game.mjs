import {hullCondition} from './hull-casualty.mjs?v=0.18.137';
import {seaIceNear} from './sea-ice.mjs?v=0.18.137';
import {createIceClock,iceHour,icePolygon} from './sea-ice-contact.mjs?v=0.18.138';
import {VOYAGE_TYPES,auctionSite,activeVoyage,voyageListed,eligibleVoyage,acceptVoyage,reconcileVoyage,voyageAction,voyageHelmLocked,voyageTravelBlocked,cancelVoyage} from './harbor-voyages.mjs?v=0.18.138';
import {deployRepellent,repellentTarget,applyRivalRepellentStanding,REPELLENT_RANGE,REPELLENT_RADIUS} from './repellent.mjs?v=0.18.134';
import {buoyStyle} from './equipment.mjs?v=0.18.138';
import {nearbyCruiseTraffic} from './cruise-traffic.mjs?v=0.18.132';
import {MATTHEW_QUAY} from './world.mjs?v=0.18.132';
import {opgMovementBlocked,visibleOpg} from './opg-encounter.mjs?v=0.18.132';
import {isLongwake} from './vessel-profile.mjs?v=0.18.132';
import {LONGWAKE_MAX,LONGWAKE_SPACING,clampLongwakeCount,longwakeBuoys,longwakeGroups,longwakeEndpointIds} from './longwake.mjs?v=0.18.132';
import {supportsStationKeeping} from './station-keeping.mjs?v=0.18.132';
import {holdingPosition,togglePositionHold,CRUISE_SPEEDS,predictedPotCatch,startDualCraneSet,dualCraneSetBlock} from './simulation.mjs?v=0.18.140';
import {isHarborhand} from './harborhand.mjs?v=0.18.132';
import {companyStanding} from './leaderboard.mjs?v=0.18.132';
import {seaFindDisplay,SEA_FIND_RANGE,SECRET_RADIUS,SECRET_RATE,spottedSeaBuoy,seaFindFlashes,seaFindItem,seaFindValue,heavySeaFind} from './sea-finds.mjs?v=0.18.138';
import {applyRivalTheft,stepSoloRival,rivalPose} from './rival.mjs?v=0.18.136';
import {createDeckCadence} from './deck-monitor.mjs?v=0.18.132';
import {acceptContract,activeContract,availableContract,contractCountdown,contractOffer} from './harbor-contracts.mjs?v=0.18.132';
import {releases} from './release-history.mjs?v=0.18.140';
import {STORM_SYSTEMS,systemStage,systemServiceCost} from './storm-systems.mjs?v=0.18.132';
import {crabCondition} from './crab-condition.mjs?v=0.18.132';
import {potChartPoint,unlocatedPot,driftCompass} from './storm-buoys.mjs?v=0.18.132';
import {beginSeaFindRecovery,beginDamageRepair,canPatchDamage,canRepairVesselSystem,repairVesselSystem} from './simulation.mjs?v=0.18.140';
import {createSoloHerald} from './herald.mjs?v=0.18.140';
import {createMarineLife} from './marine-life.mjs?v=0.18.132';
import {createMarketVideo} from './market-video.mjs?v=0.18.132';
import {hasDualCranes,workingCraneSide} from './crane-style.mjs?v=0.18.138';
import {longwakeFeedPose,craneParkPose,deckWorkPose,returningCranePose,towedNetPose} from './deck-work.mjs?v=0.18.138';
import {createHeraldView} from './herald-view.mjs?v=0.18.140';
import {createCrewChatter} from './crew-chatter.mjs?v=0.18.138';
import {initFishingChart} from './fishing-chart.mjs?v=0.18.140';
import {deckSign} from './vessel-profile.mjs?v=0.18.132';
import {drawFishingPlan} from './vessel-plan.mjs?v=0.18.138';
import {drawPrecipitation} from './precipitation.mjs?v=0.18.140';
import {dockServiceOptions,buyDockServices} from './simulation.mjs?v=0.18.140';
import {skillRank,shopReady} from './career.mjs?v=0.18.138';
import {salmonMarket,isTowedNet,towNetLimit} from './salmon-market.mjs?v=0.18.132';
import {OVERBOARD_NOTICE,settleOverboard,dispatchReplacement,replacementPose} from './man-overboard.mjs?v=0.18.135';
import {seaLane,usesGulfCorridor} from './navigation.mjs?v=0.18.132';
import {createLightClock} from './atmosphere.mjs?v=0.18.132';
import {newWorldCode,newPlayerToken,cleanPlayerName,createMultiplayer,createPeerSmoother,createWorldClock} from './multiplayer.mjs?v=0.18.140';
import {startWaypointTravel,advanceWaypointTravel} from './time-to-waypoint.mjs?v=0.18.140';
import {CRAB_SPECIES,crabSpeciesName} from './crab-species.mjs?v=0.18.132';
import {LIGHTING_PROFILES} from './light-upgrades.mjs?v=0.18.132';
import {claimFirstBoatGrant,firstBoatNotice} from './first-boat.mjs?v=0.18.140';
import {crabGroundQuote,crabCargoQuote,crabMarketHoursRemaining,marketCycle} from './catch-value.mjs?v=0.18.138';
import {watchDonations,appendDonation} from './donation-feed.mjs?v=0.18.132';
import {DONATION_FEED_URL} from './donation-config.mjs?v=0.18.132';
import {watchUpdates,formatUpdateNotice,createAutoReload,takeUpdateResume,installedUpdates} from './update-check.mjs?v=0.18.132';
import {energyPrice,solarPower} from './energy.mjs?v=0.18.132';
import {heatedDeckStatus} from './vessel-ice.mjs?v=0.18.136';
import {createMessageQueue} from './message-queue.mjs?v=0.18.132';
import {rivalReveal,buoyReveal} from './maritime-fog.mjs?v=0.18.132';
import {visibleFleet} from './fleet-visuals.mjs?v=0.18.132';
import {transitionWeather,renderSeaWeather} from './weather-transition.mjs?v=0.18.132';
import {ownedUpgrades,createLastHaul} from './hud-status.mjs?v=0.18.138';
import {createIntro} from './intro.mjs?v=0.18.132';
import {fleetNoticeCount} from './fleet.mjs?v=0.18.140';
import {redeemDeveloperCode} from './developer-code.mjs?v=0.18.140';
import {potSoakStage,potCapacity} from './pot-soak.mjs?v=0.18.138';
import {volkovPotsOnDeck} from './volkov-pots.mjs?v=0.18.138';
import {createLiveWeather} from './live-weather.mjs?v=0.18.132';
import {dockingStage,PORT_QUAYS,nearestQuay,nearestServiceQuay,serviceOnlyQuayAt,serviceApproach,isDockingJob} from './harbor.mjs?v=0.18.132';
import {fuelEconomy,fuelToGround} from './fuel-economy.mjs?v=0.18.132';
import {scanSonar,drawSonar} from './sonar.mjs?v=0.18.140';
import {sonarRadius} from './sonar-signal.mjs?v=0.18.138';
import {rareById,rareCount,rareValue} from './rare-catch.mjs?v=0.18.132';
import {clipChartWater,drawCoastLand} from './chart-water.mjs?v=0.18.132';
import {crabMarketClockHour} from './crab-market-clock.mjs?v=0.18.132';
import {groundFishingPressure,syncFishingPressureMarket} from './fishing-log.mjs?v=0.18.132';
import {groundsAt,groundReport,sortGroundReports,groundMotion} from './fishing-grounds.mjs?v=0.18.132';
import {createSoundscape} from './soundscape.mjs?v=0.18.138';
import {daylightAt,WORLD_CENTER,WORLD_BOUNDS,GULF_CHART_CENTER,PLACES,worldToGeo,clearWater,SERVICE_ONLY_QUAYS} from './world.mjs?v=0.18.132';
import {getLanguage,setLanguage,formatMoney,translateText,localizeTree} from './i18n.mjs?v=0.18.140';
import {createShop} from './shop.mjs?v=0.18.140';
import {restoreSeason,seasonJSON} from './saves.mjs?v=0.18.140';
import {vesselStats,toggleAutomation} from './career.mjs?v=0.18.138';
import {startLongwakeSet,startLongwakeHaul,cancelLongwake,longwakeIntelligent,longwakeHelmLocked,longwakeSpeedLimit,pickupAllPots,skipperCommand,createGame,step,notify,conditions,depthAt,sellAuctionCatch,PORT,distance,nearPort,handlePot,dock,undock,canUndock,service,beginTow,towDestination,towFee,getUnstuck,clamp,potAction,POT_RANGE,jobProgress,setAutopilot,autopilotRouteStart,applyAutopilotRoute,setRudder,potBearing,workingSide} from './simulation.mjs?v=0.18.140';
import {createOcean,drawFallback} from './ocean.mjs?v=0.18.132';
import {createScene,surfaceHeight,zoomCamera} from './scene.mjs?v=0.18.140';
import {drawGroundMotion,drawSonarRange,createChartView,chartPoint,chartWorld,panChart,zoomChart,followVessel,fitPots,updateChartFollow,remainingWaypoints} from './chart.mjs?v=0.18.132';
import {createWake} from './wake.mjs?v=0.18.132';
import {advanceVoyage} from './voyage.mjs?v=0.18.140';
let sonarFrame='';const messageQueue=createMessageQueue();let ownedSignature='';const lastHaulDisplay=createLastHaul();
const wake=createWake(),heraldView=createHeraldView(),soloHerald=createSoloHerald();
const $=id=>document.getElementById(id),canvas=$('world'),ctx=canvas.getContext('2d'),sea=$('ocean'),chart=$('chart'),map=chart.getContext('2d');
const sandbox=document.body.dataset.sandbox==='true';
const gameVersion=new URL(import.meta.url).searchParams.get('v'),updateQuery='dw-update',updateKey='dangerous-waters-auto-update';
const seenReleaseKey='dangerous-waters-last-seen-release';
let seenRelease=null;
if(!sandbox)try{seenRelease=localStorage.getItem(seenReleaseKey);}catch{}
function acknowledgeRelease(){
 seenRelease=gameVersion;
 try{if(!sandbox)localStorage.setItem(seenReleaseKey,gameVersion);}catch{}
}
const requestedUpdate=new URL(location.href).searchParams.get(updateQuery);
let autoResume=null,updateReleasing=false;
if(!sandbox&&requestedUpdate)try{
 const record=JSON.parse(sessionStorage.getItem(updateKey));
 if(record?.version===requestedUpdate)autoResume=takeUpdateResume(record,gameVersion);
 sessionStorage.removeItem(updateKey);
}catch{}
let state=createGame(),saved=false,saveAvailable=true;const multiplayer=createMultiplayer(),peerSmoother=createPeerSmoother();
if(sandbox){state.money=9000000;state.hour=11;if(document.body.dataset.layoutCheck==='true')state.career.parts.sonar=3;state.message='Isolated career test: your real season is untouched.';}
else try{const loaded=restoreSeason(JSON.parse(localStorage.getItem('dangerous-waters-v1')));if(loaded){state=loaded;saved=true;}}catch{}
let preferredLanguage=state.language||'en';if(!sandbox)try{preferredLanguage=localStorage.getItem('dangerous-waters-language')||preferredLanguage;}catch{}setLanguage(preferredLanguage);state.language=getLanguage();
const fontSizeButton=$('font-size'),fontSizeStorage='dangerous-waters-font-size';
let smallFont=false;
if(!sandbox)try{smallFont=localStorage.getItem(fontSizeStorage)==='small';}catch{}
function showFontSize(){
 document.documentElement.dataset.fontSize=smallFont?'small':'big';
 fontSizeButton.setAttribute('aria-pressed',String(smallFont));
 fontSizeButton.textContent=translateText(smallFont?'FONT · SMALL':'FONT · BIG');
}
showFontSize();
for(const context of [ctx,map]){const drawText=context.fillText.bind(context);context.fillText=(text,...args)=>drawText(translateText(text),...args);}
const chartView=createChartView(state.x,state.y);
const keys=new Set();let width=innerWidth,height=innerHeight,dpr=1,view={x:state.x,y:state.y,scale:1.55,dpr:1},clock=0,last=performance.now(),fps=60,uiTimer=0,saveTimer=0,timeSpeed=3,started=false,toastAge=0,lastMessage='';
let visualWeather={...conditions(state)};let weatherPoll=0,weatherStorage=null;try{if(!sandbox)weatherStorage=localStorage;}catch{}const liveWeather=createLiveWeather({storage:weatherStorage});
let quality=matchMedia('(pointer:coarse)').matches?1:2;try{const saved=sandbox?null:localStorage.getItem('dw-graphics-quality');if(saved!==null&&['0','1','2'].includes(saved))quality=Number(saved);}catch{}
$('graphics-quality').value=String(quality);
let scene3D=null,sceneError='';try{scene3D=createScene($('scene'),{quality});}catch(error){sceneError=error.message;$('renderer').title='3D could not start: '+error.message;}
$('graphics-quality').disabled=!scene3D;
const renderer=scene3D?{gpu:false,label:scene3D.label}:await createOcean(sea);let gpu=renderer.gpu;$('renderer').textContent=renderer.label;
$('graphics-quality').onchange=e=>{quality=Number(e.target.value);scene3D?.setQuality(quality);try{if(!sandbox)localStorage.setItem('dw-graphics-quality',String(quality));}catch{}};
if(scene3D){sea.style.display='none';$('scene').addEventListener('scenelost',()=>{scene3D=null;gpu=false;$('graphics-quality').disabled=true;$('renderer').textContent='FALLBACK · 2D';});}
const cameraViewToggle=$('deck-monitor-view');
const cameraPanel=$('deck-monitor'),cameraScreen=$('deck-monitor-screen'),cameraToggle=$('deck-monitor-toggle'),
 cameraImage=$('deck-monitor-image'),cameraState=$('deck-monitor-state'),cameraWait=$('deck-monitor-wait'),
 cameraPref='dangerous-waters-deck-camera',cameraDue=createDeckCadence();
let cameraView='deck';
let cameraOpen=!matchMedia('(max-width: 600px)').matches,cameraReady=false,lastDeckRenderKey='',supportTimer=null;
if(!sandbox)try{const stored=localStorage.getItem(cameraPref);if(stored!==null)cameraOpen=stored==='open';}catch{}
function updateDeckMonitor(){
 const sv=getLanguage()==='sv',canRender=!!scene3D&&!scene3D.deckMonitorUnavailable;
 cameraPanel.hidden=!started;
 cameraScreen.hidden=!cameraOpen;
 cameraToggle.textContent=cameraOpen?(sv?'DÖLJ':'HIDE'):(sv?'VISA':'SHOW');
 cameraToggle.setAttribute('aria-expanded',String(cameraOpen));
 const isBow=cameraView==='bow';
 $('deck-monitor-title').textContent=isBow?(sv?'FÖRKAMERA':'BOW CAM'):(sv?'DÄCKSKAMERA':'DECK CAM');
 cameraViewToggle.textContent=isBow?(sv?'DÄCK':'DECK'):(sv?'FÖR':'BOW');
 cameraViewToggle.setAttribute('aria-label',isBow?(sv?'Visa arbetsdäcket':'Show working deck'):(sv?'Visa ut över fören':'Look ahead over the bow'));
 cameraViewToggle.setAttribute('aria-pressed',String(isBow));
 cameraViewToggle.hidden=!cameraOpen||!canRender;
 cameraImage.setAttribute('aria-label',isBow?(sv?'Livevy ut över fören':'Live view over the bow'):(sv?'Livevy över arbetsdäcket':'Live view of the working deck'));
 cameraState.hidden=!cameraReady||!canRender;
 cameraState.textContent=state.paused?(sv?'PAUSAD':'PAUSED'):'LIVE · 20 FPS';
 cameraWait.hidden=cameraReady&&canRender;
 cameraWait.textContent=canRender?(sv?'Väntar på livebild…':'Waiting for the live view…'):(sv?'Däckskameran kräver WebGL 2.':'The deck camera requires WebGL 2.');
}
cameraViewToggle.onclick=()=>{cameraView=cameraView==='deck'?'bow':'deck';lastDeckRenderKey='';updateDeckMonitor();};
cameraToggle.onclick=()=>{
 cameraOpen=!cameraOpen;lastDeckRenderKey='';
 if(!sandbox)try{localStorage.setItem(cameraPref,cameraOpen?'open':'closed');}catch{}
 updateDeckMonitor();
};
let lastRenderKey='';
let cameraZoom=.74,cameraOverhead=false;
$('camera-mode').onclick=()=>{cameraOverhead=!cameraOverhead;scene3D?.setTilt(cameraOverhead?1.9:1);$('camera-mode').textContent=cameraOverhead?'CAMERA · OVERHEAD':'CAMERA · ANGLED';};
function adjustCameraZoom(factor){cameraZoom=zoomCamera(cameraZoom,factor);scene3D.setZoom(cameraZoom);}
canvas.addEventListener('wheel',e=>{if(!scene3D)return;e.preventDefault();adjustCameraZoom(1.1**Math.sign(e.deltaY));},{passive:false});
let pinchDistance=0;
const touchDistance=touches=>touches.length===2?Math.hypot(touches[0].clientX-touches[1].clientX,touches[0].clientY-touches[1].clientY):0;
canvas.addEventListener('touchstart',e=>{pinchDistance=touchDistance(e.touches);},{passive:true});
canvas.addEventListener('touchmove',e=>{if(!scene3D)return;const next=touchDistance(e.touches);if(next&&pinchDistance){e.preventDefault();adjustCameraZoom(pinchDistance/next);}pinchDistance=next;},{passive:false});
for(const event of ['touchend','touchcancel'])canvas.addEventListener(event,e=>{pinchDistance=touchDistance(e.touches);},{passive:true});
sea.addEventListener('oceanlost',()=>{gpu=false;$('renderer').textContent='FALLBACK · 2D';});
function resize(){width=innerWidth;height=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5);for(const c of [sea,canvas]){c.width=Math.round(width*dpr);c.height=Math.round(height*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);view.scale=width<760?1.2:1.65;view.dpr=dpr;}
addEventListener('resize',resize);resize();
const pos=(x,y)=>({x:(x-view.x)*view.scale+width*.5,y:(y-view.y)*view.scale+height*.53});
const money=v=>Math.round(v).toLocaleString('en-US')+' kr';
const hh=h=>`${String(Math.floor(h)%24).padStart(2,'0')}:${String(Math.floor((h%1)*60)).padStart(2,'0')}`;
function save(){state.language=getLanguage();if(sandbox)return false;try{const snapshot={...state};delete snapshot.remotePlayers;delete snapshot.multiplayerOnline;delete snapshot.multiplayerHasPeers;delete snapshot.hoseTarget;delete snapshot.auctionSight;localStorage.setItem('dangerous-waters-v1',seasonJSON(snapshot));saveAvailable=true;return true;}catch{saveAvailable=false;return false;}}
addEventListener('beforeunload',()=>{if(!updateReleasing)save();});
function togglePause(){if(!started||state.tow||$('harbor').open||$('career').open||$('chart-dialog').open)return;state.paused=!state.paused;keys.clear();save();updateUI();}
function keyboardCode(e){return ({a:'KeyA',d:'KeyD',w:'KeyW',s:'KeyS',x:'KeyX',e:'KeyE',u:'KeyU'})[e.key?.toLowerCase()]||e.code||e.key;}
function centerRudder(){for(const code of ['KeyA','KeyD','ArrowLeft','ArrowRight'])keys.delete(code);setRudder(state,0);}
addEventListener('keydown',e=>{const code=keyboardCode(e);if(state.tow||$('owned-dialog').open||$('radio-dialog').open||$('intro').open||$('code-dialog').open||$('save-confirm').open||$('message-popup').open||$('dock-services').open)return;if(($('career').open||$('harbor').open||$('chart-dialog').open)&&code!=='Escape')return;if(code!=='Escape'&&(e.target.closest('select,textarea,input:not([type=range]),[contenteditable=true]')||(e.target.closest('button')&&code==='Enter')))return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code))e.preventDefault();if(e.repeat)return;if(code==='Escape'){if($('chart-dialog').open){e.preventDefault();$('chart-dialog').close();}else if($('career').open)$('career').close();else if($('harbor').open)$('harbor').close();else togglePause();return;}if(!started||state.paused||$('harbor').open||$('career').open)return;keys.add(code);if(['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(code))setRudder(state,state.rudder*35+(['KeyA','ArrowLeft'].includes(code)?-2:2));if(code==='KeyX')centerRudder();if(code==='Space'){handlePot(state);save();}if(code==='KeyE'){dock(state);save();}if(code==='KeyU')castOffFromControls();});
addEventListener('keyup',e=>keys.delete(keyboardCode(e))); addEventListener('blur',()=>keys.clear());
if(sandbox)document.querySelector('.intro-foot').textContent='ISOLATED CAREER CHECK · NO SAVING';
$('start').textContent=saved?'CONTINUE YOUR SEASON →':'TAKE COMMAND →';
function ensureWorldIdentity(){const fresh=!state.ownWorldId||!state.worldId||!state.playerToken;state.ownWorldId||=newWorldCode();state.worldId||=state.ownWorldId;state.playerToken||=newPlayerToken();$('world-id').textContent=state.worldId;if(fresh)save();}
let nameWasPaused=false;function requestPlayerName(){if(!cleanPlayerName(state.playerName)){nameWasPaused=state.paused;state.paused=true;localizeTree($('player-name-dialog'));$('player-name-dialog').showModal();}}
$('player-name-save').onclick=()=>{const name=cleanPlayerName($('player-name-input').value);if(!name)return;state.playerName=name;ensureWorldIdentity();save();$('player-name-dialog').close();state.paused=nameWasPaused;updateUI();};
$('join-world').onclick=()=>{if(!cleanPlayerName(state.playerName)){requestPlayerName();return;}$('world-input').value='';$('world-error').textContent='';localizeTree($('join-world-dialog'));$('join-world-dialog').showModal();};
$('join-world-confirm').onclick=async()=>{const id=$('world-input').value.trim().toUpperCase();if(!/^[A-Z0-9]{6}$/.test(id)){$('world-error').textContent=translateText('Enter a six-character World ID.');return;}ensureWorldIdentity();const old=state.worldId;state.worldId=id;multiplayer.reset();peerSmoother.reset();await multiplayer.sync(state,id===state.ownWorldId);if(multiplayer.status!=='online'){state.worldId=old;multiplayer.reset();peerSmoother.reset();$('world-error').textContent=translateText('World not found or server unavailable.');return;}save();$('world-id').textContent=id;$('join-world-dialog').close();};
const intro=createIntro({dialog:$('intro'),video:$('intro-video'),skip:$('intro-skip'),onFinish:()=>{started=true;state.paused=false;canvas.setAttribute('tabindex','0');canvas.focus();updateUI();requestPlayerName();}});
function continueSeason(paused=false){started=true;state.paused=paused;canvas.setAttribute('tabindex','0');canvas.focus();updateUI();requestPlayerName();}
$('start').onclick=()=>{enableSound();$('welcome').close();if(saved)continueSeason();else {if(!saved&&!seenRelease&&!requestedUpdate)acknowledgeRelease();intro.start();}};
if(!(autoResume&&saved))$('welcome').showModal();
$('pause').onclick=togglePause;
const chartPanel=document.querySelector('.chart-panel'),chartHome=document.createComment('chart-home');chartPanel.before(chartHome);
const focusChartTarget=()=>($('chart-dialog').open?chart:canvas).focus({preventScroll:true});
const fishingChart=initFishingChart({state:()=>state,save,focus:()=>canvas.focus(),redraw:()=>updateUI(),fit:points=>fitPots(chartView,points,chart.width,chart.height)});
let chartDpr=1;const chartFont=(big=11,small=8)=>{map.font=`${(smallFont?small:big)*chartDpr}px monospace`;};
function resizeChart(){const r=chart.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.5),w=Math.max(1,Math.round(r.width*ratio)),h=Math.max(1,Math.round(r.height*ratio));chartDpr=ratio;if(chart.width!==w||chart.height!==h){chart.width=w;chart.height=h;}drawChart();}
new ResizeObserver(resizeChart).observe(chart);
$('chart-expand').onclick=()=>{const dialog=$('chart-dialog');if(dialog.open){dialog.close();return;}keys.clear();$('chart-dialog-body').append(chartPanel);dialog.showModal();$('chart-expand').textContent='MINIMIZE';$('chart-expand').setAttribute('aria-label','Minimize chart');$('chart-expand').setAttribute('aria-expanded','true');resizeChart();chart.focus();updateUI();};
$('chart-focus-pots').onclick=()=>{if(fitPots(chartView,state.pots.map(potChartPoint),chart.width,chart.height))drawChart();};
$('chart-dialog-close').onclick=()=>$('chart-dialog').close();$('chart-dialog').addEventListener('close',()=>{chartHome.after(chartPanel);$('chart-expand').textContent='EXPAND';$('chart-expand').setAttribute('aria-label','Enlarge chart');$('chart-expand').setAttribute('aria-expanded','false');resizeChart();save();updateUI();canvas.focus();});
const chartCursor=e=>{const r=chart.getBoundingClientRect();return {x:(e.clientX-r.left)*chart.width/r.width,y:(e.clientY-r.top)*chart.height/r.height};};
let chartDrag=null;
chart.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();const p=chartCursor(e);zoomChart(chartView,Math.exp(-clamp(e.deltaY,-150,150)*.003),p.x,p.y,chart.width,chart.height);drawChart();},{passive:false});
chart.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();chartDrag=chartCursor(e);chart.setPointerCapture(e.pointerId);chart.dataset.dragging='true';});
chart.addEventListener('pointermove',e=>{if(!chartDrag)return;const p=chartCursor(e);panChart(chartView,p.x-chartDrag.x,p.y-chartDrag.y);chartDrag=p;drawChart();});
for(const event of ['pointerup','pointercancel','lostpointercapture'])chart.addEventListener(event,()=>{chartDrag=null;chart.dataset.dragging='false';if(event==='pointerup')focusChartTarget();});
const waypointWorkers=new Set();
let planningWaypoint=false;
function cancelWaypointSearch(){
 for(const worker of waypointWorkers)worker.terminate();
 waypointWorkers.clear();planningWaypoint=false;
}
function requestWaypoint(target,append,tail=[]){
 if(state.tow||longwakeHelmLocked(state)||voyageHelmLocked(state))return;
 cancelWaypointSearch();
 const vessel=state,previous=state.autopilot,start=autopilotRouteStart(state,append);
 const noRoute=()=>{state.message='No navigable route to destination. Choose a point in open water.';updateUI();};
 if(!target||!start){noRoute();return;}
 const from={x:start.x,y:start.y};
 function applyRoute(route){
  cancelWaypointSearch();
  if(state!==vessel||state.autopilot!==previous){updateUI();return;}
  const now=autopilotRouteStart(state,append);
  if(!now||!route?.length){noRoute();return;}
  if(Math.hypot(now.x-from.x,now.y-from.y)>2){
   if(!seaLane(now,from,28,{remaining:250,deadline:performance.now()+30})){noRoute();return;}
   route.unshift(from);
  }
  const destination=tail.at(-1)||target;
  if(!applyAutopilotRoute(state,destination.x,destination.y,append,[...route,...tail])){noRoute();return;}
  save();updateUI();
 }
 function launch(start,end,grid,complete){
  let worker;
  try{
   worker=new Worker(new URL('./waypoint-worker.mjs?v=0.18.132',import.meta.url),{type:'module'});
   waypointWorkers.add(worker);
   const done=route=>{
    if(!waypointWorkers.delete(worker))return;
    worker.terminate();
    complete(route);
   };
   worker.onmessage=({data})=>done(data);
   worker.onerror=()=>done(null);
   worker.postMessage({from:start,target:end,grid});
   return true;
  }catch{
   if(worker){waypointWorkers.delete(worker);worker.terminate();}
   return false;
  }
 }
 function searchWholeRoute(){
  const grids=[{}, {resolution:105,margin:.45,maxNodes:35000}, {resolution:65,margin:.8,maxNodes:35000}];
  for(const grid of grids)launch(from,target,grid,route=>{
   if(route?.length||!waypointWorkers.size)applyRoute(route);
  });
 }
 const dx=target.x-from.x,dy=target.y-from.y;
 const joins=[1/3,2/3].map(f=>({x:from.x+dx*f,y:from.y+dy*f}));
 if(!usesGulfCorridor(from,target)&&Math.hypot(dx,dy)>120000&&joins.every(p=>clearWater(p.x,p.y,100))){
  const points=[from,...joins,target],legs=new Array(3);
  let complete=0;
  for(let i=0;i<3;i++){
   if(!launch(points[i],points[i+1],{},route=>{
    if(!route?.length){
     cancelWaypointSearch();searchWholeRoute();
     planningWaypoint=waypointWorkers.size>0;
     if(!planningWaypoint)noRoute();
     return;
    }
    legs[i]=route;
    if(++complete===3)applyRoute(legs.flat());
   })){
    cancelWaypointSearch();searchWholeRoute();break;
   }
  }
 }else searchWholeRoute();
 if(!waypointWorkers.size){
  if(tail.length||!setAutopilot(state,target.x,target.y,append,{remaining:60000,deadline:performance.now()+180}))noRoute();
  else{save();updateUI();}
  return;
 }
 planningWaypoint=true;
 updateUI();
}
canvas.addEventListener('contextmenu',e=>{
 if(!started||document.querySelector('dialog[open]'))return;
 e.preventDefault();
 const bounds=canvas.getBoundingClientRect(),x=e.clientX-bounds.left,y=e.clientY-bounds.top;
 const target=scene3D?scene3D.seaPoint(x,y):{x:view.x+(x-width*.5)/view.scale,y:view.y+(y-height*.53)/view.scale};
 requestWaypoint(target,e.shiftKey);
});
chart.addEventListener('contextmenu',e=>{e.preventDefault();const p=chartCursor(e),target=chartWorld(chartView,p.x,p.y,chart.width,chart.height);requestWaypoint(target,e.shiftKey);});
chart.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home','Enter'].includes(e.key))return;e.stopPropagation();const pan=35;if(e.key==='ArrowLeft')panChart(chartView,pan,0);else if(e.key==='ArrowRight')panChart(chartView,-pan,0);else if(e.key==='ArrowUp')panChart(chartView,0,pan);else if(e.key==='ArrowDown')panChart(chartView,0,-pan);else if(e.key==='+'||e.key==='=')zoomChart(chartView,1.3,chart.width/2,chart.height/2,chart.width,chart.height);else if(e.key==='-')zoomChart(chartView,1/1.3,chart.width/2,chart.height/2,chart.width,chart.height);else if(e.key==='Home'){followVessel(chartView,state);}else if(e.key==='Enter')requestWaypoint({x:chartView.x,y:chartView.y},e.shiftKey);else return;e.preventDefault();drawChart();});
for(const b of document.querySelectorAll('[data-chart-area]'))b.onclick=()=>{chartView.follow=false;const serviceQuay=SERVICE_ONLY_QUAYS.find(q=>q.id===b.dataset.chartArea);if(b.dataset.chartArea==='harbor'){chartView.x=0;chartView.y=-1000;chartView.scale=.035;}else if(b.dataset.chartArea==='matthew'){chartView.x=MATTHEW_QUAY.x;chartView.y=MATTHEW_QUAY.y;chartView.scale=.035;}else if(serviceQuay){const approach=serviceApproach(serviceQuay);chartView.x=approach.x;chartView.y=approach.y;chartView.scale=.28;}else if(b.dataset.chartArea==='region'){chartView.x=-15000;chartView.y=5000;chartView.scale=.0012;}else if(b.dataset.chartArea==='gulf'){chartView.x=GULF_CHART_CENTER.x;chartView.y=GULF_CHART_CENTER.y;chartView.scale=Math.min(chart.width/1300000,chart.height/1050000);}else{chartView.x=WORLD_CENTER.x;chartView.y=WORLD_CENTER.y;chartView.scale=Math.min(chart.width/(WORLD_BOUNDS.right-WORLD_BOUNDS.left),chart.height/(WORLD_BOUNDS.bottom-WORLD_BOUNDS.top))*.88;}drawChart();focusChartTarget();};
$('chart-center').onclick=()=>{followVessel(chartView,state);drawChart();};
let waypointTravel=null;
$('time-to-waypoint').onclick=()=>{if(state.tow||state.opgVessel||voyageTravelBlocked(state))return;if(waypointTravel){waypointTravel=null;state.message='Time to waypoint cancelled.';updateUI();return;}if($('chart-dialog').open)$('chart-dialog').close();waypointTravel=startWaypointTravel(state);if(!waypointTravel){state.message='Set an autopilot waypoint and finish any active work or repairs first.';updateUI();return;}keys.clear();state.message=state.deckJob?.kind==='undock'?'Casting off, then skipping to the next waypoint…':'Travelling to next waypoint…';updateUI();};
$('ap-cancel').onclick=()=>{if(state.tow)return;cancelWaypointSearch();state.autopilot=null;state.rudder=0;state.message='Autopilot disengaged. Manual helm control.';updateUI();save();};
$('speed-target').addEventListener('pointerup',()=>canvas.focus({preventScroll:true}));
$('renderer').onclick=()=>{$('code-input').value='';$('code-dialog').returnValue='';keys.clear();$('code-dialog').showModal();$('code-input').focus();};
$('code-cancel').onclick=()=>$('code-dialog').close('cancel');
$('code-dialog').addEventListener('close',()=>{
 const code=$('code-input').value;
 if($('code-dialog').returnValue==='redeem'&&redeemDeveloperCode(state,code)){
  if(code==='Go to harbor'){
   cancelWaypointSearch();waypointTravel=null;Object.assign(wake,createWake());
   view.x=state.x;view.y=state.y;followVessel(chartView,state);
  }
  save();updateUI();
 }
 canvas.focus();
});
$('speed-target').oninput=e=>{state.desiredKnots=Number(e.target.value);};
const repellentButton=$('deploy-repellent');
let repellentInFlight=false;
const repellentLabels={
 'no-charge':'No repellent canisters aboard.',
 busy:'Repellent deployment already in progress.',
 'no-competitor':'No eligible competitor buoy within repellent range.',
 'target-changed':'The competitor buoy is no longer available. Canister kept.',
 unreachable:'Could not reach the competitor. Canister kept.'
};
function updateRepellentButton(){
 if(!repellentButton)return;
 const count=state.equipment?.repellent||0;
 repellentButton.hidden=count<1||nearPort(state);
 if(repellentButton.hidden)return;
 const target=repellentTarget(state,{multiplayer});
 repellentButton.disabled=repellentInFlight||!target||state.paused||!!(state.deckJob||state.tow||state.overboard)||!!waypointTravel;
 repellentButton.textContent=translateText('DEPLOY REPELLENT')+' · '+count;
 repellentButton.title=target?target.name+' · '+translateText('POT')+' '+target.id+' · '+Math.round(target.meters)+' m · '+REPELLENT_RADIUS+' m '+translateText('radius'):
  translateText('No eligible competitor buoy within repellent range.')+' ('+REPELLENT_RANGE+' m)';
}
if(repellentButton)repellentButton.onclick=async()=>{
 if(repellentButton.disabled||repellentInFlight||nearPort(state))return;
 const season=state;
 repellentInFlight=true;updateRepellentButton();
 const result=await deployRepellent(season,{multiplayer}).finally(()=>{repellentInFlight=false;});
 if(season===state){
  notify(state,result.ok?'Repellent deployed. Nearby competitor pots fill at half speed while active.':repellentLabels[result.reason]||repellentLabels.unreachable);
  save();updateUI();canvas.focus({preventScroll:true});
 }
};
const cruiseGroup=$('cruise-speed');
const cruiseChoices=cruiseGroup?[null,...CRUISE_SPEEDS].map(value=>{
 const label=document.createElement('label'),input=document.createElement('input'),caption=document.createElement('span');
 input.type='radio';input.name='cruise-speed';input.value=value??'auto';
 caption.textContent=value===null?'AUTO':value==='max'?'MAX':value+' KN';
 label.append(input,caption);cruiseGroup.lastElementChild.append(label);
 input.onchange=()=>{if(!input.checked)return;state.cruiseKnots=value;save();};
 return {input,value};
}):[];

$('rudder-target').oninput=e=>{setRudder(state,Number(e.target.value));updateUI();save();};$('rudder-center').onclick=()=>{centerRudder();updateUI();save();canvas.focus();};
$('lights').textContent=state.lights===false?'WORK LIGHTS OFF':'WORK LIGHTS ON';$('lights').setAttribute('aria-pressed',String(state.lights!==false));
$('lights').onclick=()=>{state.lights=state.lights===false;$('lights').textContent=state.lights?'WORK LIGHTS ON':'WORK LIGHTS OFF';$('lights').setAttribute('aria-pressed',String(state.lights));};
function setTimeSpeed(value){timeSpeed=value;for(const button of document.querySelectorAll('[data-time-speed]'))button.setAttribute('aria-pressed',String(Number(button.dataset.timeSpeed)===value));}
for(const button of document.querySelectorAll('[data-time-speed]'))button.onclick=()=>setTimeSpeed(Number(button.dataset.timeSpeed));
// Contracts use the season clock and credit both the player and owned fleet at the specified port.
const contracts=document.createElement('section'),contractTitle=document.createElement('h3'),
 contractSummary=document.createElement('p'),contractButton=document.createElement('button');
contracts.className='harbor-contract';contracts.append(contractTitle,contractSummary,contractButton);
$('sell').before(contracts);
const voyageBoard=document.createElement('section'),voyagePanel=document.createElement('section');
voyageBoard.id='rare-voyage-board';voyageBoard.className='harbor-contract voyage-board';voyageBoard.hidden=true;
voyagePanel.id='rare-voyage-panel';voyagePanel.className='panel voyage-panel';voyagePanel.hidden=true;
contracts.after(voyageBoard);$('owned-toggle').after(voyagePanel);
const auctionPanel=document.createElement('section');auctionPanel.className='panel voyage-panel';auctionPanel.hidden=true;auctionPanel.id='offshore-auction-panel';voyagePanel.after(auctionPanel);
const voyageTitle=document.createElement('h3'),voyageText=document.createElement('p'),voyageButtons=document.createElement('div');
voyageTitle.id='voyage-panel-heading';voyagePanel.setAttribute('aria-labelledby',voyageTitle.id);
voyageButtons.className='voyage-buttons';voyagePanel.append(voyageTitle,voyageText,voyageButtons);
let voyageClaiming=false,lastBoard='',lastAuction='',lastVoyageActions='',voyageRelease=null,voyageRetryAt=0;
const charterText=(en,sv)=>getLanguage()==='sv'?sv:en;
const charterName=def=>charterText(def.name,def.nameSv||def.name);
const charterButton=(name,action,disabled=false)=>{
 const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=action;b.disabled=disabled;return b;
};
const charterContext=()=>({depthAt,weather:conditions(state),stats:vesselStats(state),sellAuction:multiplier=>sellAuctionCatch(state,activeVoyage(state),multiplier)});
const voyageErrors={
 taken:['Another captain accepted this contract.','En annan kapten hann före.'],
 active:['You already have an active special contract.','Du har redan ett aktivt specialkontrakt.'],
 offline:['The shared contract board is unavailable.','Den gemensamma kontraktstavlan är inte tillgänglig.'],
 unsupported:['The shared contract board is unavailable.','Den gemensamma kontraktstavlan är inte tillgänglig.'],
 unavailable:['The offer is no longer available.','Erbjudandet finns inte längre.'],
 timeout:['No confirmation. Try again to check the claim.','Ingen bekräftelse. Försök igen för att kontrollera bokningen.'],
 busy:['A request is already in progress.','En begäran pågår redan.']
};
const voyageAtHarbor=()=>nearPort(state)&&!serviceOnlyQuayAt(state)&&Math.abs(state.speed)<1&&!state.deckJob&&!state.tow&&!state.overboard;
function updateVoyageSync(){
 if(!started||voyageClaiming)return;
 if(reconcileVoyage(state,multiplayer))save();
 const claim=multiplayer.voyageBoard?.active,list=state.harborVoyagesSeen||[];
 if(!claim||!list.includes(claim.id)||voyageRelease||performance.now()<voyageRetryAt)return;
 voyageRetryAt=performance.now()+3500;
 voyageRelease=multiplayer.completeVoyageContract?.(claim.id);
 Promise.resolve(voyageRelease).catch(()=>{}).finally(()=>{voyageRelease=null;});
}
async function requestVoyageClaim(offer){
 if(voyageClaiming||(!voyageAtHarbor()&&offer.kind!=='auction')||!eligibleVoyage(state,offer))return;
 const season=state;voyageClaiming=true;updateVoyageUI();
 let r;
 try{r=await acceptVoyage(season,offer,multiplayer);}catch{r={ok:false,reason:'offline'};}finally{voyageClaiming=false;}
 if(season!==state)return;
 if(!r.ok)notify(state,charterText(...(voyageErrors[r.reason]||voyageErrors.unavailable)));
 save();updateUI();
}
function updateAuctionNotice(){
 const offer=voyageListed(state,multiplayer),site=offer?.kind==='auction'?auctionSite(offer):null;
 auctionPanel.hidden=!started||!site||voyageAtHarbor();
 if(auctionPanel.hidden){state.auctionSight=null;lastAuction='';return;}
 state.auctionSight=site;
 const allowed=eligibleVoyage(state,offer),n=Math.ceil(Math.hypot(site.x-state.x,site.y-state.y)/1852);
 const sign=[offer.id,allowed,n,getLanguage(),voyageClaiming,!!state.tow].join('/');
 if(sign===lastAuction)return;
 lastAuction=sign;
 const title=document.createElement('h3'),hint=document.createElement('p');
 title.textContent=charterText('Floating Auction','Flytande fångstauktion');
 hint.textContent=n+' NM · '+charterText('Offshore buyer. Better price than Dutch Harbor.','Köparfartyg till havs. Bättre pris än Dutch Harbor.');
 const target=site.approach||site;
 auctionPanel.replaceChildren(title,hint,
  charterButton(charterText('Show on chart','Visa på kartan'),()=>showVoyageChart(target)),
  charterButton(charterText('Accept sale slot','Boka försäljning'),()=>requestVoyageClaim(offer),!allowed||voyageClaiming||!!state.tow));
}
function updateVoyageBoard(){
 if(!$('harbor').open)return;
 const listed=voyageAtHarbor()?voyageListed(state,multiplayer):null,offer=listed?.kind==='auction'?null:listed,def=offer&&VOYAGE_TYPES[offer.kind],sv=getLanguage()==='sv';
 const allowed=def&&eligibleVoyage(state,offer),rawBlock=def?.block?.(state),block=def&&(sv?def.blockSv?.(state)||rawBlock:rawBlock);
 const clock=multiplayer.voyageBoard?.hour??state.hour,remaining=offer?Math.max(1,Math.ceil(offer.closesAt-clock)):0;
 const sig=JSON.stringify([offer?.id,allowed,block,remaining,sv,voyageClaiming]);
 voyageBoard.hidden=!def;
 if(sig===lastBoard)return;
 lastBoard=sig;voyageBoard.replaceChildren();
 if(!def)return;
 const title=document.createElement('h3'),text=document.createElement('p'),summary=document.createElement('p');
 title.textContent=charterText('Rare harbor voyage','Sällsynt hamnkontrakt')+' · '+charterName(def);
 text.textContent=charterText(def.description||'',def.descriptionSv||def.description||'');
 summary.textContent=formatMoney(def.reward)+' · '+charterText(remaining+' game hours to claim',remaining+' speltimmar att acceptera')+(offer.shared?' · '+charterText('First captain to accept','Först till kvarn'):'');
 const pick=charterButton(charterText('Accept contract','Acceptera kontrakt'),()=>requestVoyageClaim(offer),voyageClaiming||!allowed);
 voyageBoard.append(title,text,summary,pick);
 if(block){const hint=document.createElement('small');hint.textContent=block;voyageBoard.append(hint);}
}
function showVoyageChart(target){
 if(!target||!Number.isFinite(target.x)||!Number.isFinite(target.y))return;
 Object.assign(chartView,{x:target.x,y:target.y,scale:target.radius>.0?Math.min(.045,chart.width/(target.radius*3)):.045,follow:false});
 if(!$('chart-dialog').open)$('chart-expand').click();else drawChart();
 focusChartTarget();
}
function plotVoyage(){
 const m=activeVoyage(state),t=m?.target;
 if(!t||voyageHelmLocked(state))return;
 const via=Array.isArray(m.via)?m.via:[],route=via.length?[...via,t].filter((p,i,a)=>i===0||Math.hypot(p.x-a[i-1].x,p.y-a[i-1].y)>1):[t];
 const tail=route.slice(1).map(p=>({...p,chartWaypoint:true}));
 const safe=tail.every((p,i)=>seaLane(route[i],p,28,{remaining:45000,deadline:performance.now()+140}));
 if(!safe){showVoyageChart(t);return;}
 requestWaypoint(route[0],false,tail);
}
function updateVoyageUI(){
 updateVoyageSync();updateVoyageBoard();updateAuctionNotice();
 const m=activeVoyage(state),end=!m&&state.harborVoyage?.result?state.harborVoyage:null;
 const def=(m||end)&&VOYAGE_TYPES[(m||end).kind];
 voyagePanel.hidden=!def||(!m&&state.hour-(end?.doneAt??0)>6);
 if(voyagePanel.hidden)return;
 voyageTitle.textContent=charterName(def);
 const time=m?Math.max(0,Math.ceil((m.deadline-state.hour)*2)/2):0;
 const objective=m?charterText(m.objective||def.description||'',m.objectiveSv||def.descriptionSv||m.objective||''):
  end.result==='complete'?charterText('Contract complete','Kontrakt klart')+' · '+formatMoney(end.paid||0):charterText('Contract closed','Kontrakt avslutat');
 const content=m?objective+' · '+charterText(time+' h left',time+' h kvar'):objective;
 if(voyageText.textContent!==content)voyageText.textContent=content;
 const actions=m?.actions||[],target=m?.target,isBlocked=!!(state.paused||state.tow||state.overboard||state.deckJob||waypointTravel);
 const sign=JSON.stringify([m?.id,getLanguage(),actions,target?.label,isBlocked,voyageHelmLocked(state),voyageAtHarbor()]);
 if(sign===lastVoyageActions)return;
 lastVoyageActions=sign;voyageButtons.replaceChildren();
 if(target){
  voyageButtons.append(charterButton(charterText('Show on chart','Visa på kartan'),()=>showVoyageChart(activeVoyage(state)?.target)));
  if(!voyageHelmLocked(state))voyageButtons.append(charterButton(charterText('Plot route','Lägg rutt'),plotVoyage,isBlocked));
 }
 for(const a of actions){
  const button=charterButton(charterText(a.label,a.labelSv||a.label),()=>{
   if(voyageAction(state,a.id,charterContext())){save();updateUI();canvas.focus({preventScroll:true});}
  },isBlocked);
  button.dataset.voyageAction=a.id;voyageButtons.append(button);
 }
 if(m&&voyageAtHarbor()&&!voyageHelmLocked(state))voyageButtons.append(charterButton(charterText('Cancel contract','Avbryt kontrakt'),()=>{
  if(cancelVoyage(state)){save();updateUI();}
 }));
}

const harborServices=$('harbor-toggle'),harborIcon=harborServices.firstElementChild,contractBadge=harborServices.lastElementChild;
harborIcon.setAttribute('aria-hidden','true');
contractBadge.setAttribute('aria-hidden','true');
const contractPort=()=> 'dutch';
const canAcceptHarborContract=port=>!state.tow&&!serviceOnlyQuayAt(state)&&nearPort(state)&&Math.abs(state.speed)<1&&!state.deckJob&&!!availableContract(state,port);
function updateHarborBadge(){
 const timer=contractCountdown(state),available=!timer&&canAcceptHarborContract(contractPort()),rare=voyageAtHarbor()&&voyageListed(state,multiplayer),badge=timer||(rare?available?'2':'1':available?'1':'↗');
 harborServices.classList.toggle('has-harbor-contract',!!(available||rare));
 harborServices.classList.toggle('has-active-contract',!!timer);
 if(contractBadge.textContent!==badge)contractBadge.textContent=badge;
 const hullRepair=state.hull<100&&state.money>0&&nearPort(state)&&Math.abs(state.speed)<1&&!state.deckJob&&!state.incident&&!state.tow&&!state.overboard;
 const systemRepair=state.moored&&state.systemDamage&&Object.keys(STORM_SYSTEMS).some(key=>state.systemDamage[key]?.wear>0&&canRepairVesselSystem(state,systemServiceCost(state,key,vesselStats(state).serviceCost)));
 const repair=!!(hullRepair||systemRepair),icon=repair?'🔧':'⚓';
 harborServices.classList.toggle('has-harbor-repair',repair);
 if(harborIcon.textContent!==icon)harborIcon.textContent=icon;
 const contractLabel=timer?translateText('Harbor Services: contract time remaining')+' '+timer:translateText(available?'Harbor Services: contract available':'HARBOR SERVICES');
 const repairLabel=repair?translateText('Repairs available'):'',label=[contractLabel,repairLabel].filter(Boolean).join(' · ');
 if(harborServices.getAttribute('aria-label')!==label)harborServices.setAttribute('aria-label',label);
 const title=[timer?translateText('Contract time remaining (game time)'):available?contractLabel:'',repairLabel].filter(Boolean).join(' · ');
 if(harborServices.title!==title)harborServices.title=title;
}
function updateContractPanel(){
 if(serviceOnlyQuayAt(state)){contracts.hidden=true;return;}
 const port=contractPort(),sv=getLanguage()==='sv';
 const active=activeContract(state),offer=active||contractOffer(state,port);
 if(!offer){contracts.hidden=true;return;}contracts.hidden=false;
 const name='Dutch Harbor',left=Math.max(0,offer.deadline-state.hour);
 const done=state.harborContract?.completed&&state.harborContract.cycle===offer.cycle,progress=Math.floor(active?.delivered||(done&&state.harborContract.port===offer.port?offer.target:0));
 contractTitle.textContent=sv?'Hamnkontrakt':'Harbor contract';
 contractSummary.textContent=sv?
   `${name} · ${crabSpeciesName(offer.species,'sv')} · ${progress}/${offer.target} kg · ${Math.ceil(left)} speltimmar kvar · +30 % vid slutförd leverans`:
   `${name} · ${crabSpeciesName(offer.species)} · ${progress}/${offer.target} kg · ${Math.ceil(left)} game hours left · +30% on completion`;
 contractButton.textContent=active?(sv?'Kontrakt aktivt':'Contract active'):done?(sv?'Kontrakt slutfört':'Contract completed'):(sv?'Ta kontraktet':'Accept contract');
 contractButton.disabled=!canAcceptHarborContract(port);
}
contractButton.onclick=()=>{if(contractButton.disabled)return;if(canAcceptHarborContract(contractPort())&&acceptContract(state,contractPort())){
 save();updateContractPanel();updateHarborBadge();
}};
$('harbor-toggle').onclick=()=>{keys.clear();$('harbor').showModal();updateUI();};$('harbor-close').onclick=()=>$('harbor').close();$('harbor').addEventListener('close',()=>canvas.focus());
function castOffFromControls(){if(undock(state)){state.paused=false;keys.clear();save();updateUI();canvas.focus();}}
$('undock-quick').onclick=castOffFromControls;$('unstuck').onclick=()=>{if(getUnstuck(state)===true){save();updateUI();}canvas.focus();};
$('undock').onclick=()=>{if(undock(state)){state.paused=false;$('harbor').close();}save();updateUI();};
$('sell').onclick=()=>{dock(state);if(isDockingJob(state.deckJob)){state.paused=false;$('harbor').close();}save();updateUI();};for(const b of document.querySelectorAll('[data-service]'))b.onclick=()=>{service(state,b.dataset.service);save();updateUI();};
$('new-season').onclick=()=>{state=createGame();multiplayer.reset();peerSmoother.reset();firstBoatAcknowledgement=false;messageQueue.reset();saved=false;setTimeSpeed(3);view.x=state.x;view.y=state.y;followVessel(chartView,state);save();$('harbor').close();started=false;state.paused=true;intro.start();updateUI();};
$('st-paul-refuel').onclick=()=>{updateUI();if(!$('harbor').open)$('harbor').showModal();};
$('rescue').onclick=()=>{
 if(state.tow||state.overboard)return;
 cancelWaypointSearch();waypointTravel=null;keys.clear();
 state.tow={phase:'film'};
 state.paused=false;$('harbor').close();save();updateUI();
};
let towPlanning=null;
function planTow(){
 const vessel=state,tow=state.tow;
 if(towPlanning===tow)return;
 towPlanning=tow;
 const from={x:state.x,y:state.y},target=towDestination();
 const grids=[{}, {resolution:105,margin:.45,maxNodes:35000}, {resolution:65,margin:.8,maxNodes:35000}];
 const workers=new Set();
 function complete(route){
  for(const worker of workers)worker.terminate();
  workers.clear();
  if(state!==vessel||state.tow!==tow)return;
  if(!beginTow(state,route)){state.tow=null;state.message='No navigable tow route to Dutch Harbor.';}
  save();updateUI();
 }
 for(const grid of grids)try{
  const worker=new Worker(new URL('./waypoint-worker.mjs?v=0.18.132',import.meta.url),{type:'module'});
  workers.add(worker);
  const done=route=>{
   if(!workers.delete(worker))return;
   worker.terminate();
   if(route?.length||!workers.size)complete(route);
  };
  worker.onmessage=({data})=>done(data);worker.onerror=()=>done(null);
  worker.postMessage({from,target,grid});
 }catch{}
 if(!workers.size)complete(null);
}

function changeSeason(action,data){if(action==='fleet-command'){
 cancelWaypointSearch();keys.clear();Object.assign(wake,createWake());
 view.x=state.x;view.y=state.y;followVessel(chartView,state);lastRenderKey='';
 void liveWeather.update(state);visualWeather={...conditions(state)};
 notify(state,data.message);
 }if(action==='boat'&&state.career.firstBoatReward==='pending'){$('career').close();save();return;}if(action==='export'){const url=URL.createObjectURL(new Blob([seasonJSON(state)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='dangerous-waters-season.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}else if(action==='import'){const loaded=restoreSeason(data);if(!loaded){company.status('Invalid or incompatible season. Your current save is unchanged.');return;}state=loaded;multiplayer.reset();peerSmoother.reset();requestPlayerName();firstBoatAcknowledgement=false;messageQueue.reset();followVessel(chartView,state);company.render();company.status('Season imported.');}save();updateUI();}
const dualSetButton=document.createElement('button');
dualSetButton.type='button';dualSetButton.id='dual-crane-set';dualSetButton.hidden=true;
$('pickup-all').parentElement.after(dualSetButton);
dualSetButton.onclick=()=>{startDualCraneSet(state);save();updateUI();canvas.focus({preventScroll:true});};
function updateDualCraneUI(){
 const active=state.secondaryDeckJob;
 dualSetButton.hidden=!vesselStats(state).dualDeckCrane||
  !(active||state.deckJob?.kind==='haul'&&!state.deckJob.seaFind&&!state.deckJob.longwakeHaul);
 if(dualSetButton.hidden)return;
 const block=dualCraneSetBlock(state);
 dualSetButton.disabled=!!block;
 dualSetButton.title=translateText(block||'Set a separate pot from the opposite side while hauling.');
 dualSetButton.textContent=active?translateText('SECOND CRANE: SETTING')+' · '+Math.round(active.elapsed/active.duration*100)+'%':translateText('SET WITH SECOND CRANE');
}
const company=createShop(()=>state,changeSeason,()=>isTowedNet(state.nets[0])?'Haul in the salmon net before changing vessels.':waypointTravel?'Finish or cancel waypoint travel before changing vessels.':'');
let pendingSeason=null;
fontSizeButton.addEventListener('keydown',e=>{if(e.code==='Space')e.stopPropagation();});
fontSizeButton.onclick=()=>{
 smallFont=!smallFont;showFontSize();
 if(!sandbox)try{localStorage.setItem(fontSizeStorage,smallFont?'small':'big');}catch{}
 lastRenderKey='';updateUI();
};
$('save-download').onclick=()=>{changeSeason('export');canvas.focus();};
$('save-upload').onclick=()=>{$('save-file').value='';$('save-file').click();};
$('save-file').onchange=async()=>{const file=$('save-file').files?.[0];if(!file)return;pendingSeason=null;keys.clear();state.paused=true;$('save-import-confirm').disabled=true;$('save-file-status').textContent='Reading save file…';$('save-confirm').showModal();try{if(file.size>2000000)throw Error('Save file is too large.');const data=JSON.parse(await file.text());if(!restoreSeason(data))throw Error('Invalid or incompatible season. Your current save is unchanged.');pendingSeason=data;$('save-file-status').textContent=file.name;$('save-import-confirm').disabled=false;}catch(error){$('save-file-status').textContent=error instanceof SyntaxError?'Invalid JSON file.':error.message;}localizeTree($('save-confirm'));};
$('save-import-cancel').onclick=()=>{$('save-confirm').close();pendingSeason=null;canvas.focus();};
$('save-import-confirm').onclick=()=>{if(!pendingSeason)return;changeSeason('import',pendingSeason);state.paused=true;save();$('save-confirm').close();pendingSeason=null;canvas.focus();};
function showSeaFindOnChart(find){
 if(find){Object.assign(chartView,{x:find.x,y:find.y,scale:.055,follow:false});drawChart();focusChartTarget();}
}
$('sea-find-chart').onclick=()=>showSeaFindOnChart(spottedSeaBuoy(state));
$('sea-ground-chart').onclick=()=>showSeaFindOnChart(state.seaFinds?.ground);
$('sea-find-recover').onclick=()=>{if(!waypointTravel)beginSeaFindRecovery(state);save();updateUI();};
$('rare-catch-open').onclick=()=>{keys.clear();company.open('collection');};
for(const select of document.querySelectorAll('[data-language]')){select.value=getLanguage();select.onchange=()=>{setLanguage(select.value);state.language=getLanguage();document.documentElement.lang=getLanguage();for(const other of document.querySelectorAll('[data-language]'))other.value=getLanguage();if(!sandbox)try{localStorage.setItem('dangerous-waters-language',getLanguage());}catch{}showFontSize();company.refresh();updateUI();save();};}
const ownedDialog=$('owned-dialog'),ownedToggle=$('owned-toggle');let ownedWasPaused;
ownedToggle.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();e.stopPropagation();if(!e.repeat)ownedToggle.click();}});
ownedToggle.onclick=()=>{ownedWasPaused=state.paused;keys.clear();state.paused=true;ownedDialog.showModal();updateUI();};
ownedDialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();ownedDialog.close();}});
ownedDialog.addEventListener('close',()=>{state.paused=ownedWasPaused;updateUI();ownedToggle.focus({preventScroll:true});});
$('shop-toggle').onclick=()=>{keys.clear();company.open('skills');};$('fleet-toggle').onclick=()=>{keys.clear();company.open('fleet');};
for(const [id,key] of [['auto-deploy','autoDeploy'],['auto-haul','autoHaul'],['intelligent-auto-set','intelligentAutoSet']])$(id).onclick=()=>{state.message=toggleAutomation(state,key).message;save();updateUI();canvas.focus();};
const stationKeepingButton=document.createElement('button');
stationKeepingButton.id='station-keeping';stationKeepingButton.type='button';stationKeepingButton.hidden=true;
stationKeepingButton.setAttribute('aria-pressed','false');
$('rudder-target').after(stationKeepingButton);
stationKeepingButton.onclick=()=>{keys.clear();if(!waypointTravel)togglePositionHold(state);updateUI();canvas.focus();};
const longwakeTools=document.createElement('section');
 longwakeTools.className='longwake-tools';longwakeTools.hidden=true;longwakeTools.setAttribute('aria-label','Longwake string fishing');
 longwakeTools.innerHTML='<label for="longwake-count">POTS ON LINE</label><select id="longwake-count"></select><div class="skipper-actions"><button id="longwake-set" type="button">SET LINE</button><button id="longwake-haul" type="button">HAUL LINE</button><button id="longwake-stop" type="button" hidden>STOP LINE</button></div><small id="longwake-status"></small>';
 $('sea-find-status').before(longwakeTools);
 for(let n=2;n<=LONGWAKE_MAX;n++)$('longwake-count').add(new Option(String(n),String(n)));
 $('longwake-count').onchange=e=>{state.career.longwakeCount=clampLongwakeCount(Number(e.target.value));save();canvas.focus();};
 for(const [id,act] of [['longwake-set',()=>startLongwakeSet(state,Number($('longwake-count').value))],['longwake-haul',()=>startLongwakeHaul(state)],['longwake-stop',()=>cancelLongwake(state,{user:true})]]){
  $(id).onclick=()=>{if(!waypointTravel)act();save();updateUI();canvas.focus();};
 }
 function showLongwake(stats){
  longwakeTools.hidden=!isLongwake(stats);
  if(longwakeTools.hidden)return;
  const w=state.longwakeWork,ready=!state.paused&&!state.deckJob&&!state.moored&&!state.tow&&!state.overboard&&!waypointTravel&&!nearPort(state),groups=longwakeGroups(state.pots);
  $('longwake-count').value=String(clampLongwakeCount(state.career.longwakeCount));
  $('longwake-count').disabled=!!w;$('longwake-set').disabled=!ready||!!w;$('longwake-haul').disabled=!ready||!!w||!groups.length;$('longwake-stop').hidden=!w;
  const n=w?groups.find(g=>g[0].longwake.id===w.id)?.length||0:0,course=w?Math.round(((w.heading*180/Math.PI+90)%360+360)%360):0;
  const intelligent=w?.mode==='set'?w.intelligent:!w&&longwakeIntelligent(state);
  $('longwake-set').textContent=translateText(intelligent?'INTELLIGENT SET LINE':'SET LINE');
  $('longwake-status').textContent=(w?(w.mode==='set'?translateText('Pots set')+' '+n+'/'+w.count+' · '+translateText('Course')+' '+course+'° · '+translateText('Course locked'):
   translateText('Pots left')+' '+n+' · '+translateText('Reeling in the connected line')):
   LONGWAKE_SPACING+' m · '+translateText('To haul, bring either end buoy astern. Longwake reels the whole line in from there.'))+(intelligent?' · '+translateText('Line starts in the two darkest sonar bands'):'');
 }
 $('pickup-all').onclick=()=>{keys.clear();pickupAllPots(state);save();updateUI();canvas.focus();};
for(const [id,kind]of [['skipper-home','home'],['skipper-pot','pot']])$(id).onclick=()=>{keys.clear();skipperCommand(state,kind);save();updateUI();canvas.focus();};
$('pot-spacing').onchange=e=>{state.career.potSpacing=Number(e.target.value);save();updateUI();canvas.focus();};
$('fishery').onchange=e=>{if(state.deckJob||isTowedNet(state.nets[0])){e.target.value=state.career.fishing;return;}state.career.fishing=e.target.value==='salmon'&&vesselStats(state).salmon?'salmon':'crab';save();updateUI();canvas.focus();};
// One audio context after a gesture; the sound effects and local soundtrack have separate levels.
let audio=null,soundOn=true,musicOn=false,legacyVolume=100,nextVoyagePing=0;
try{if(!sandbox){
 musicOn=localStorage.getItem('dangerous-waters-music')==='on';
 const stored=Number(localStorage.getItem('dangerous-waters-volume')??100);
 if(Number.isFinite(stored))legacyVolume=clamp(stored,0,100);
}}catch{}
function bindAudioVolume(id,key,fallback,apply){
 const slider=$(id),output=$(id+'-value');
 let value=fallback;
 try{if(!sandbox)value=Number(localStorage.getItem(key)??fallback);}catch{}
 value=clamp(Number.isFinite(value)?value:fallback,0,100);
 slider.value=value;output.textContent=value+'%';
 slider.oninput=()=>{
  value=clamp(Number(slider.value),0,100);output.textContent=value+'%';
  try{if(!sandbox)localStorage.setItem(key,String(value));}catch{}
  apply(value/100);
 };
 return ()=>value;
}
const getEffectsVolume=bindAudioVolume('volume','dangerous-waters-effects-volume',legacyVolume,value=>audio?.setVolume(value));
const getMusicVolume=bindAudioVolume('music-volume','dangerous-waters-music-volume',legacyVolume,value=>audio?.setMusicVolume(value));
const marketVideo=createMarketVideo($('market-video'),$('market-video-player'),{playback:()=>({muted:!soundOn||!getEffectsVolume(),volume:getEffectsVolume()/100})});
let marketState=state,marketRoom=null;
function enableSound(){if(!soundOn&&!musicOn)return;try{audio??=createSoundscape();audio.setVolume(getEffectsVolume()/100);audio.setMusicVolume(getMusicVolume()/100);void audio.resume().catch(()=>{});}catch{}}
// An automatic reload resumes the season without the Start click that unlocks Web Audio.
function wakeGameAudio(event){
 if(started&&event.isTrusted&&navigator.userActivation?.isActive!==false&&audio?.ac.state!=='running')enableSound();
}
document.addEventListener('click',wakeGameAudio,true);
document.addEventListener('keydown',wakeGameAudio,true);
$('sound').textContent='SOUND ON';$('sound').setAttribute('aria-pressed','true');
function showMusicControl(){const button=$('music');button.textContent=translateText(musicOn?'MUSIC ON':'MUSIC OFF');button.setAttribute('aria-pressed',String(musicOn));}
$('music').onclick=()=>{musicOn=!musicOn;try{if(!sandbox)localStorage.setItem('dangerous-waters-music',musicOn?'on':'off');}catch{}enableSound();showMusicControl();};
$('sound').onclick=()=>{soundOn=!soundOn;enableSound();$('sound').textContent=soundOn?'SOUND ON':'SOUND OFF';$('sound').setAttribute('aria-pressed',String(soundOn));};
let activeMessageKind='',firstBoatAcknowledgement=false,firstBoatWasPaused=false;
$('message-popup').addEventListener('cancel',e=>{e.preventDefault();if(activeMessageKind==='whatsNew')$('message-popup-ok').click();});
$('message-popup-ok').onclick=()=>{if(activeMessageKind==='whatsNew')acknowledgeRelease();if(activeMessageKind==='firstBoat')claimFirstBoatGrant(state);if(activeMessageKind==='overboard')dispatchReplacement(state,PORT);$('message-popup').close();keys.clear();canvas.focus();save();updateUI();};
document.addEventListener('visibilitychange',()=>{if(document.hidden)audio?.updateMusic(visualWeather,false);});
const stopDonations=watchDonations({url:DONATION_FEED_URL,receive:text=>{
 appendDonation(state,text);
 const spot=$('support-spot');spot.textContent=text;spot.hidden=false;
 clearTimeout(supportTimer);supportTimer=setTimeout(()=>{spot.hidden=true;},9000);
}});addEventListener('pagehide',event=>{if(!event.persisted)stopDonations();},{once:true});
const automaticUpdate=createAutoReload({
 attempted:requestedUpdate,
 safe:()=>!document.hidden&&(!started?$('welcome').open&&document.querySelectorAll('dialog[open]').length===1:
  !document.querySelector('dialog[open]')&&!state.deckJob&&!state.tow&&!state.overboard&&!state.incident&&!state.specialCatchFilm&&
  state.career.firstBoatReward!=='pending'&&!isTowedNet(state.nets[0])&&!waypointTravel&&!planningWaypoint&&
  !state.autopilot&&!state.skipperMission&&!keys.size&&(state.paused||state.moored||Math.abs(state.speed)<.35&&Math.abs(state.desiredKnots)<.1)),
 save:()=>!started||save(),
 announce:version=>{
  const message=getLanguage()==='sv'?`Uppdaterar till ${version} automatiskt om ett ögonblick…`:`Automatically updating to ${version} in a moment…`;
  if(started)state.message=message;else document.querySelector('.intro-foot').textContent=message;
 },
 reload:version=>{
  const url=new URL(location.href);url.searchParams.set(updateQuery,version);
  if(started)try{
   sessionStorage.setItem(updateKey,JSON.stringify({version,paused:state.paused,at:Date.now()}));
  }catch{return false;}
  updateReleasing=true;location.replace(url.href);
 }
});
const stopUpdateChecks=sandbox?()=>{}:watchUpdates({currentVersion:gameVersion,notify:version=>automaticUpdate.offer(version)});
addEventListener('pagehide',event=>{if(!event.persisted)stopUpdateChecks();},{once:true});
function showQueuedMessage(){messageQueue.collect(state);if(!started||document.querySelector('dialog[open]'))return;if(state.tow?.phase==='film'){
 intro.start({source:'./tow.mp4?v=0.18.132',onFinish:()=>{state.tow.phase='planning';save();updateUI();}});return;
}
if(state.tow?.phase==='planning'){planTow();return;}
if(state.tow)return;
if(state.specialCatchFilm){
 intro.start({source:'./special-catch.mp4?v=0.18.132',onFinish:()=>{state.specialCatchFilm=false;save();updateUI();}});return;
}
if(state.overboard?.phase==='film'){save();intro.start({source:state.crewLosses>1?'./another-lost.mp4?v=0.18.132':'./man-overboard.mp4?v=0.18.132',onFinish:()=>{settleOverboard(state);save();updateUI();}});return;}
if(state.overboard?.phase==='notice'){activeMessageKind='overboard';keys.clear();$('message-popup-title').textContent='MAN OVERBOARD';const cost=state.overboard.cost;
 $('message-popup-text').textContent=translateText(OVERBOARD_NOTICE)+(Number.isFinite(cost)?'\n\n'+translateText('Funeral and family payment:')+' '+formatMoney(cost)+' (10%).':'');localizeTree($('message-popup'));$('message-popup').showModal();$('message-popup-ok').focus();return;}if(state.career.firstBoatReward==='pending'&&!firstBoatAcknowledgement){firstBoatWasPaused=state.paused;state.paused=true;save();$('intro').setAttribute('aria-label',translateText('First boat celebration'));$('intro-video').setAttribute('aria-label',translateText('First boat celebration video'));intro.start({source:'./new-boat.mp4',onFinish:()=>{firstBoatAcknowledgement=true;state.paused=firstBoatWasPaused;messageQueue.enqueue({kind:'firstBoat',text:firstBoatNotice(getLanguage())});updateUI();}});return;}if(!sandbox&&seenRelease!==gameVersion){
 const changes=installedUpdates(releases,gameVersion,seenRelease),sv=getLanguage()==='sv',language=getLanguage();
 if(changes.length){
  activeMessageKind='whatsNew';keys.clear();
  $('message-popup-title').textContent=sv?'NYTT I SPELET':"WHAT’S NEW";
  $('message-popup-text').textContent=changes.map(r=>r.version+'\n'+(r.notes[language]?.length?r.notes[language]:r.notes.en).map(l=>'• '+l).join('\n')).join('\n\n');
  $('message-popup').showModal();$('message-popup-ok').focus();return;
 }
}const entry=messageQueue.next();if(!entry)return;activeMessageKind=entry.kind;keys.clear();if(entry.kind==='update')save();$('message-popup-title').textContent=entry.kind==='firstBoat'?'YOUR FIRST BOAT':entry.kind==='update'?'GAME UPDATE AVAILABLE':entry.kind==='incident'?'REPAIR & VESSEL ALERT':'FLEET RADIO';$('message-popup-text').textContent=entry.kind==='update'&&entry.version?formatUpdateNotice(entry.version,entry.notes,getLanguage()):entry.text;localizeTree($('message-popup'));$('message-popup').showModal();$('message-popup-ok').focus();}
let offeredMooring=state.moored,dockQuote=[];
const dockServices=$('dock-services'),dockServiceList=$('dock-service-list'),dockServiceAccept=$('dock-service-accept');
let selectedDockServices=[],dockServiceTotal=0;
function refreshDockTotal(){
 selectedDockServices=dockQuote.filter(({id})=>dockServiceList.elements.namedItem(id)?.checked);
 dockServiceTotal=selectedDockServices.reduce((total,option)=>total+option.cost,0);
 const affordable=state.money>=dockServiceTotal;
 $('dock-service-total').textContent=formatMoney(dockServiceTotal);
 $('dock-service-funds').hidden=affordable;
 dockServiceAccept.disabled=!selectedDockServices.length||!affordable;
}
function renderDockOptions(options,selected=new Set()){
 dockQuote=options;
 dockServiceList.replaceChildren(...options.map(({id,label,detail,count,cost})=>{
  const row=document.createElement('label'),box=document.createElement('input'),name=document.createElement('span'),price=document.createElement('strong');
  box.type='checkbox';box.name=id;box.checked=selected.has(id);
  name.textContent=translateText(label)+(count?` (${count})`:'');
  if(detail){const caption=document.createElement('small');caption.textContent=translateText(detail);name.append(caption);}
  price.textContent=formatMoney(cost);row.append(box,name,price);return row;
 }));
 refreshDockTotal();
}
dockServiceList.onchange=refreshDockTotal;
$('dock-service-decline').onclick=()=>dockServices.close();
dockServiceAccept.onclick=()=>{
 if(state.moored!==offeredMooring){dockServices.close();return;}
 const ids=selectedDockServices.map(({id})=>id);
 if(!buyDockServices(state,ids,dockServiceTotal)){
  const options=dockServiceOptions(state);
  if(options.length){
   renderDockOptions(options,new Set(ids));
   $('dock-service-refresh').hidden=false;
  }else dockServices.close();
  return;
 }
 dockServices.close();save();updateUI();
};
dockServices.addEventListener('close',()=>canvas.focus());
function offerDockServices(){
 if(!started||!state.moored||state.moored===offeredMooring||document.querySelector('dialog[open]'))return;
 const options=dockServiceOptions(state);
 if(state.deckJob||state.tow||state.overboard)return;
 offeredMooring=state.moored;
 if(!options.length)return;
 $('dock-service-refresh').hidden=true;
 renderDockOptions(options);keys.clear();localizeTree(dockServices);dockServices.showModal();
}
const radioDialog=$('radio-dialog'),radioTarget=$('radio-target'),radioDraft=$('radio-draft'),incomingRadio=$('radio-incoming');
let shownRadio=null,replyingTo=null,sendingRadio=false,radioRoster='';
function syncRadioTargets(){
 const online=multiplayer.status==='online';
 const peers=online?multiplayer.peers.filter(p=>p.name):[];
 const signature=JSON.stringify([getLanguage(),peers.map(({id,name})=>[id,name])]);
 if(signature!==radioRoster){
  radioRoster=signature;
  const selected=replyingTo?.sender??radioTarget.value;
  radioTarget.replaceChildren(new Option(translateText('Select a vessel'),''),...peers.map(p=>{
   const duplicate=peers.some(other=>other.id!==p.id&&other.name===p.name);
   return new Option(duplicate?`${p.name} · ${p.id.slice(-4)}`:p.name,p.id);
  }));
  radioTarget.value=peers.some(p=>p.id===selected)?selected:'';
 }
 radioTarget.disabled=sendingRadio||!!replyingTo;
 $('radio-send').disabled=sendingRadio||!radioTarget.value||!radioDraft.value.trim();
 return online?peers.length:0;
}
function openRadio(call=null){
 if(sendingRadio)return;
 keys.clear();replyingTo=call;radioDraft.value='';radioTarget.value='';
 const count=syncRadioTargets();
 if(call&&[...radioTarget.options].some(o=>o.value===call.sender))radioTarget.value=call.sender;
 $('radio-status').textContent=count?'':'No other vessels online in this world.';
 radioDialog.showModal();syncRadioTargets();
 (radioTarget.value?radioDraft:radioTarget).focus();
}
$('radio-toggle').onclick=()=>openRadio();
$('radio-cancel').onclick=()=>radioDialog.close();
radioDialog.addEventListener('close',()=>{keys.clear();refreshRadio();});
radioTarget.onchange=radioDraft.oninput=syncRadioTargets;
$('radio-form').onsubmit=async event=>{
 event.preventDefault();
 const target=radioTarget.value,text=radioDraft.value.trim(),original=replyingTo;
 if(sendingRadio||!target||!text||original&&original.sender!==target)return;
 sendingRadio=true;syncRadioTargets();$('radio-status').textContent='Sending radio call…';
 try{
  await multiplayer.sendRadio(target,text);
  if(original)void multiplayer.dismissRadio(original).catch(()=>{});
  if(radioDialog.open)radioDialog.close();
 }catch{
  $('radio-status').textContent='Could not send. The vessel may be offline or have an unanswered call from you.';
 }finally{sendingRadio=false;syncRadioTargets();}
};
$('radio-reply').onclick=()=>{if(shownRadio)openRadio(shownRadio);};
$('radio-dismiss').onclick=()=>{
 if(!shownRadio)return;
 void multiplayer.dismissRadio(shownRadio).catch(()=>{});
 refreshRadio();
};
function refreshRadio(){
 if(radioDialog.open)syncRadioTargets();
 const online=multiplayer.status==='online';
 const call=started&&online&&!state.tow&&!state.overboard&&!document.querySelector('dialog[open]')?multiplayer.radioCalls[0]:null;
 incomingRadio.hidden=!call;
 shownRadio=call;
 if(!call)return;
 if($('radio-from').textContent!==call.name)$('radio-from').textContent=call.name;
 if($('radio-received').textContent!==call.text)$('radio-received').textContent=call.text;
 $('radio-reply').disabled=sendingRadio||!multiplayer.peers.some(p=>p.id===call.sender);
}
function updateSeaFindUI(){
 const {buoy,last,ground}=seaFindDisplay(state);
 const meters=buoy?distance(state,buoy):Infinity,sv=getLanguage()==='sv',locale=sv?'sv':'en',value=seaFindValue(state);
 const find=last?.id?seaFindItem(last.id):null;
 let text=buoy?`${translateText('BLINKING BUOY')} · ${Math.round(meters)} m`:'';
 if(heavySeaFind(buoy))text+=sv?' · Tung bärgning':' · Heavy lift';
 if(buoy&&state.deckJob?.seaFind)text+=sv?' · Bärgning pågår':' · Recovering';
 if(last?.kind==='logbook')text+=`
${ground?(sv?'Loggbok: hemligt krabbgrund markerat på sjökortet.':'Logbook: secret crab ground marked on the chart.'):(sv?'Loggbokens grund är borta.':'The logbook ground is gone.')}`;
 else if(last?.kind==='volkov')text+=`
${sv?'Bärgat: en Volkov-tina, 200 kg och 3× fyllning.':'Recovered: a Volkov pot, 200 kg and 3× fill rate.'}`;
 else if(last?.kind==='rare')text+=`
${sv?'Specialfynd':'Special catch'}: ${rareById(last.id)?.name||''}`;
 else if(find)text+=`
${find.name[locale]} · ${find.value?formatMoney(find.value):sv?'Inget värde':'No sale value'}
${find.description[locale]}`;
 if(value)text+=`
${sv?'Bärgarlön i Dutch Harbor':'Salvage payout at Dutch Harbor'}: ${formatMoney(value)}`;
 const box=$('sea-find-status'),content=text.trim();box.hidden=!content;if(box.textContent!==content)box.textContent=content;
 $('sea-find-chart').hidden=!buoy;
 $('sea-ground-chart').hidden=!ground;
 $('sea-find-recover').hidden=!buoy||meters>=SEA_FIND_RANGE||state.deckJob?.seaFind===true;
 $('sea-find-recover').disabled=!!(state.paused||state.deckJob||state.moored||state.tow||state.overboard||waypointTravel);
}
const globalPlayersBadge=$('global-players');
const globalPlayersValue=globalPlayersBadge.querySelector('b');
const globalPlayersLabel=globalPlayersBadge.lastElementChild;
let lastGlobalPlayersCount,lastGlobalPlayersLanguage;
function updateGlobalPlayers(){
 globalPlayersBadge.hidden=!started;
 if(!started)return;
 const count=multiplayer.globalPlayers,sv=getLanguage()==='sv';
 if(count===lastGlobalPlayersCount&&sv===lastGlobalPlayersLanguage)return;
 lastGlobalPlayersCount=count;lastGlobalPlayersLanguage=sv;
 globalPlayersBadge.classList.toggle('count-available',count!==null);
 globalPlayersValue.textContent=count??'–';
 globalPlayersLabel.textContent=sv?'SPELARE ONLINE':count===1?'PLAYER ONLINE':'PLAYERS ONLINE';
 globalPlayersBadge.title=count===null?(sv?'Spelarantalet är inte tillgängligt just nu':'Player count currently unavailable'):
  (sv?'Aktiva spelare i alla världar':'Active players across all worlds');
}
function updateUI(){
 updateGlobalPlayers();
 company.updateCaptainChange();
 updateSeaFindUI();
 updateDualCraneUI();
 showMusicControl();
 const towing=!!state.tow;
 for(const element of document.querySelectorAll('header, .left-panel, .right-panel > :not(.chart-panel), footer .controls, footer .simulation > :not(#renderer), .side-instruments, #kofi-support'))element.inert=towing;

 updateHarborBadge();updateVoyageUI();
 if($('harbor').open)updateContractPanel();
 updateDeckMonitor();
 showQueuedMessage();
 offerDockServices();
 refreshRadio();
 soloHerald.sync(state);
 heraldView.update(state.worldId,started&&!towing&&!state.overboard&&!document.querySelector('dialog[open]'),()=>soloHerald.take()??multiplayer.nextHerald());
 updateSonar();
 const stats=vesselStats(state);state.electricDrive=stats.powertrain==='electric';$('scene').setAttribute('aria-label',`Three-dimensional view of the sea and ${stats.name}`);canvas.setAttribute('aria-label',`Sea and fishing vessel ${stats.name}`);const lineHelm=longwakeHelmLocked(state),limit=lineHelm?longwakeSpeedLimit(state,stats):Math.ceil(stats.top*1.94384);
 updateRepellentButton();
 for(const {input,value} of cruiseChoices)if(input.checked!==(state.cruiseKnots===value))input.checked=state.cruiseKnots===value;
 $('speed-target').max=limit;$('speed-target').min=lineHelm?0:-3;$('speed-target').step=lineHelm?.1:.5;$('speed-target').disabled=voyageHelmLocked(state)||lineHelm&&limit===0;
 $('rudder-target').disabled=lineHelm||voyageHelmLocked(state);$('rudder-center').disabled=lineHelm||voyageHelmLocked(state);$('vessel-name').textContent='F/V '+stats.name.toUpperCase();$('watermark-name').textContent='F/V '+stats.name.toUpperCase();$('vessel-type').textContent=`${stats.length.toFixed(1)} M · ${stats.type.toUpperCase()} · ${stats.crew} CREW`;
 const w=conditions(state),heading=((state.heading*180/Math.PI+90)%360+360)%360;
 stationKeepingButton.hidden=!supportsStationKeeping(stats);
 if(!stationKeepingButton.hidden){
  const hold=holdingPosition(state,stats,w);
  stationKeepingButton.disabled=!hold.active&&!!hold.blocked;
  stationKeepingButton.textContent=translateText(hold.active?'STATION KEEPING · ON':'STATION KEEPING · OFF');
  stationKeepingButton.title=translateText(hold.blocked||'Hold position near a buoy. Uses extra diesel.');
  stationKeepingButton.setAttribute('aria-pressed',String(hold.active));
 }
 const solar=$('solar-input');
 if(solar){
  solar.hidden=stats.powertrain!=='electric';
  if(!solar.hidden){
   const kw=solarPower(stats,watchHour(),w).toFixed(1);
   const label='SOLAR INPUT · '+(getLanguage()==='sv'?kw.replace('.',','):kw)+' kW';
   if(solar.textContent!==label&&solar.textContent!==translateText(label))solar.textContent=label;
  }
 }
 const heater=$('heated-deck'),heat=heatedDeckStatus(state,stats,w);
 if(heater){
  heater.hidden=heat.mode==='absent';
  if(!heater.hidden){
   const label=heat.mode==='heating'?translateText('HEATED DECK · ON')+' · '+heat.load.toLocaleString(getLanguage()==='sv'?'sv-SE':'en-US',{maximumFractionDigits:2})+' '+translateText(heat.unit):
    translateText(heat.mode==='unpowered'?'HEATED DECK · NO POWER':heat.mode==='suspended'?'HEATED DECK · PAUSED':'HEATED DECK · STANDBY');
   if(heater.textContent!==label)heater.textContent=label;
   heater.dataset.mode=heat.mode;
  }
 }
 const fieldJob=state.deckJob?.kind==='damageRepair',damageProgress=fieldJob?Math.round(jobProgress(state)*100):0;
 const iceJob=state.deckJob?.kind==='deice',iceTask=iceJob?(state.incident?'DE-ICING WAITING FOR REPAIRS':Math.abs(state.speed)>.01?'SLOWING FOR DE-ICING':'CHIPPING ICE'):null;
 const crewStatus=fieldJob?translateText(STORM_SYSTEMS[state.deckJob.component].name)+' · '+translateText('FIELD REPAIR')+' '+damageProgress+'%':iceTask?translateText(iceTask):state.deckJob?.kind==='undock'?(state.deckJob.route?dockingStage(state.deckJob.route,state.deckJob.elapsed):'Letting go mooring lines'):state.moored?(stats.bowDock?'Secured bow-first. Hold empty. Ready for service.':'Secured alongside. Hold empty. Ready for service.'):state.incident?`${state.incident.name} · repair ${Math.ceil(state.incident.remaining/stats.repair)}s`:scene3D?.crewStatus||'Deck crew standing by';if($('crew-status').textContent!==crewStatus)$('crew-status').textContent=crewStatus;
 $('speed').textContent=(Math.abs(state.speed)*1.94384).toFixed(1);$('heading').textContent=String(Math.round(heading)%360).padStart(3,'0')+'°';$('watch').textContent=`DAY ${String(Math.floor(watchHour()/24)+1).padStart(2,'0')} · ${hh(watchHour())}`;$('pause').textContent=state.paused?'▶':'Ⅱ';$('pause').setAttribute('aria-label',state.paused?'Resume game':'Pause game');
 const crabInHold=state.cargo>0;
 $('crab-price-label').textContent=crabInHold?'CRAB AVG. IN HOLD':'LOCAL CRAB PRICE';
 $('crab-price').title=crabInHold?'Average landed price of the crab you have caught, before loan repayment.':'Estimated local crab price if hauled now, before loan repayment.';
 $('crab-price').textContent=formatMoney(crabCargoQuote(state,stats.priceBonus)*crabCondition(state))+' / KG';$('hull').textContent=Math.round(state.hull)+'%';$('hull-meter').value=state.hull;$('fuel').textContent=Math.round(state.fuel)+(stats.powertrain==='electric'?' kWh':' L');$('energy-label').textContent=stats.powertrain==='electric'?'BATTERY':'DIESEL';$('energy-service').textContent=stats.powertrain==='electric'?'SHORE CHARGE':'REFUEL DIESEL';$('energy-service-detail').textContent=stats.powertrain==='electric'?`2 kr / kWh · fill to ${stats.tank} kWh`:`9.50 kr / liter · fill to ${stats.tank} L`;$('fuel-meter').max=stats.tank;$('fuel-meter').value=state.fuel;$('rudder-angle').textContent=(state.rudder>0?'+':'')+Math.round(state.rudder*35)+'°';if(document.activeElement!==$('rudder-target'))$('rudder-target').value=Math.round(state.rudder*35);const targetSpeed=lineHelm?clamp(state.desiredKnots||0,0,limit):state.desiredKnots||0;$('throttle').textContent=targetSpeed.toFixed(1)+' KN';if(document.activeElement!==$('speed-target'))$('speed-target').value=targetSpeed;
 const action=potAction(state),supportOnly=isHarborhand(stats);const potText=state.tow?(state.tow.phase==='travel'?`BEING TOWED TO DUTCH HARBOR · ${(state.speed*1.94384).toFixed(1)} KN`:'WAITING FOR TOW') :state.overboard?'WAITING FOR REPLACEMENT CREW':fieldJob?translateText('FIELD REPAIR')+' · '+damageProgress+'%':iceJob?translateText(iceTask)+' · '+Math.round(jobProgress(state)*100)+'%':state.deckJob?.kind==='undock'?`UNDOCKING · ${Math.round(jobProgress(state)*100)}%`:state.moored?'MOORED · UNDOCK OR SET TARGET SPEED TO CAST OFF':state.deckJob?.kind==='serviceDock'?`${translateText('DOCKING FOR SERVICE')} · ${Math.round(jobProgress(state)*100)}%`:state.deckJob?.kind==='unload'?`DOCKING / UNLOADING · ${Math.round(jobProgress(state)*100)}%`:supportOnly?'SUPPORT VESSEL · FLEET & FINANCE FOR REPAIRS':state.career.fishing==='salmon'?(state.deckJob?`NET WORK · ${Math.round(jobProgress(state)*100)}%`:isTowedNet(state.nets[0])?`NET TOWING · ${Math.floor(state.nets[0].towKg)} / ${towNetLimit(state,stats)} KG · SPACE TO HAUL EARLY`:state.nets.length?`SPACE · RETRIEVE SALMON NET · ${Math.round(distance(state,state.nets[0]))} / 120 M · ${(state.hour-state.nets[0].setAt).toFixed(1)} H SOAK`:'SPACE · SET SALMON NET'):state.deckJob?`${state.deckJob.kind==='unload'?'DOCKING / UNLOADING':state.deckJob.kind==='haul'?'HAULING':'SETTING'} · ${Math.round(jobProgress(state)*100)}%`:action.inRange&&action.pot?.crawler?translateText('Crawler moving')+` · ${Math.round(action.meters)} M`:action.inRange&&!action.canHaul&&stats.hauler==='bow'?translateText('Line up the buoy with the opening in the bow.'):action.inRange&&!action.canHaul?`BUOY ${action.pot.id} · APPROACH ${stats.hauler.toUpperCase()} WORKING AREA`:action.inRange?`SPACE · HAUL POT ${action.pot.id} · ${Math.round(action.meters)} / ${POT_RANGE} M`:`SPACE · SET NEW POT${action.pot?' · NEAREST '+Math.round(action.meters)+' M':''}`;if($('pot-action').textContent!==potText)$('pot-action').textContent=potText;$('pot-action').dataset.mode=state.deckJob?'busy':action.inRange&&!action.canHaul?'blocked':action.inRange?'haul':'deploy';
 const watchTemp=$('watch-temperature');watchTemp.textContent=Number.isFinite(w.temperature)?w.temperature.toFixed(1)+' °C':'– °C';watchTemp.dataset.freezing=String(w.temperature<0);watchTemp.title=translateText('Air temperature');
 const wind=translateText('Wind'),seas=translateText('Seas');
 const precip=(w.snow||0)>.05?translateText('Snow'):(w.rain||0)>.05?translateText('Rain'):w.fog>.65?translateText('Dense fog'):'';
 $('watch-conditions').title=translateText('Significant wave height; individual waves vary.');
 $('watch-conditions').textContent=[precip,wind+' '+Math.round(w.wind)+' kn',seas+' '+w.waves.toFixed(1)+' m'].filter(Boolean).join(' · ');
 const live=state.realWeather;
 $('weather-source').textContent=live?.status==='cached'?'Cached weather':live?.value?.marineEstimated?'Estimated waves':live?'Live weather':state.weatherStatus==='fallback'?'Live weather unavailable · simulated conditions':'Connecting to live weather · simulated conditions';
 const iceDisplay=$('weather-ice');iceDisplay.hidden=!iceJob&&!(state.ice>.01);iceDisplay.textContent=translateText('VESSEL ICE')+' · '+Math.round((state.ice||0)*100)+'%';
 const economy=fuelEconomy(state,stats,w);$('fuel-economy-value').textContent=economy.litersPerNm!==null?`${economy.litersPerNm.toFixed(2)} ${stats.powertrain==='electric'?'kWh':'L'}/NM`:economy.rate>0?'IDLE':'ENGINE OFF';$('fuel-burn-meter').value=economy.burn;$('fuel-burn-label').textContent=economy.burn>.75?'HIGH BURN':economy.burn>.4?'MODERATE BURN':'LOW BURN';$('fuel-economy').dataset.band=economy.burn>.75?'high':economy.burn>.4?'moderate':'low';
 $('rare-catch-open').textContent=`SPECIAL CATCHES · ${rareCount(state)} ABOARD · ${money(rareValue(state))}`;
 $('cargo').textContent=state.cargo+state.salmon;$('catch-split').textContent=`${state.cargo} / ${state.salmon} kg`;$('cargo-meter').max=stats.capacity;$('cargo-capacity').textContent=stats.capacity.toLocaleString(getLanguage()==='sv'?'sv-SE':'en-US')+' KG';const haul=lastHaulDisplay(state.lastHaul,performance.now());$('last-haul').hidden=!haul;if(haul){$('last-haul').textContent='+'+haul.kg+' KG';$('last-haul').title=state.lastHaul?.crabSpecies?crabSpeciesName(state.lastHaul.crabSpecies,getLanguage()):'';$('last-haul').style.opacity=haul.opacity;}$('cargo-meter').value=state.cargo+state.salmon;const volkovDeck=volkovPotsOnDeck(state);$('deck').textContent=`${state.deck-volkovDeck} / ${stats.potCapacity}`;$('volkov-deck').textContent=volkovDeck;$('volkov-deck-row').hidden=!(volkovDeck||state.pots.some(p=>p.volkov)||state.deckJob?.volkov||state.suspendedDeckWork?.volkov);$('pots').textContent=state.pots.length;$('money').textContent=money(state.money);$('depth').textContent=`DEPTH ${depthAt(state.x,state.y)} M`;const geo=worldToGeo(state.x,state.y);$('coordinates').textContent=`${geo.lat.toFixed(4)}° N ${Math.abs(geo.lon).toFixed(4)}° ${geo.lon<0?'W':'E'}`;$('sea-position').textContent=`${depthAt(state.x,state.y)} M DEPTH · ${Math.round(distance(state,nearestServiceQuay(state)))} M TO HARBOR`;
 fishingChart.update();
 refreshStormService(stats);
 showLongwake(stats);
 const collecting=state.skipperMission?.kind==='pickupAll',pickupUnlocked=!!(skillRank(state.career,'pickupAll')&&skillRank(state.career,'autoHaul'));$('pickup-all').disabled=supportOnly||!!state.longwakeWork&&!collecting||!pickupUnlocked||(!collecting&&(!!state.deckJob||!state.pots.length));$('pickup-all').textContent=collecting?'CANCEL PICKUP ALL':pickupUnlocked?'PICKUP ALL POTS':'PICKUP ALL POTS · LOCKED';$('pickup-all').setAttribute('aria-pressed',String(collecting));
 for(const [id,rank,label]of [['skipper-home',1,'RETURN & DOCK'],['skipper-pot',2,'OLDEST POT']]){const locked=(skillRank(state.career,'steer')||0)<rank;$(id).disabled=locked||!!state.deckJob||(id==='skipper-pot'&&!state.pots.length);$(id).textContent=label+(locked?' · LOCKED':'');}
 const servicePort=serviceOnlyQuayAt(state),serviceMooring=!!(servicePort&&state.moored);
 const berthButton=$('st-paul-refuel');
 berthButton.hidden=!servicePort;
 berthButton.disabled=!!state.deckJob;
 if(servicePort)berthButton.textContent=servicePort.chartName+' · '+translateText('HARBOR SERVICES');
 const harborName=$('harbor-site');if(harborName)harborName.textContent=translateText(servicePort?servicePort.name.toUpperCase()+' / SERVICE ONLY':'DUTCH HARBOR / SERVICE BERTH');
 $('rescue').textContent='REQUEST TOW · '+money(towFee(state));
 const ready=nearPort(state)&&Math.abs(state.speed)<1&&!state.deckJob&&!state.incident;$('shop-toggle').hidden=!nearPort(state)||!!servicePort;$('shop-toggle').disabled=!shopReady(state);const notices=fleetNoticeCount(state);$('fleet-alert').textContent=notices?'✉ '+notices:'';$('fleet-alert').hidden=!notices;$('fleet-toggle').classList.toggle('has-fleet-message',notices>0);$('fleet-toggle').title=notices?(getLanguage()==='sv'?'Flottmeddelanden som kräver uppmärksamhet':'Fleet messages need attention'):'';$('pot-spacing').value=String(stats.spacing);$('pot-spacing').disabled=supportOnly||!skillRank(state.career,'autoDeploy')||state.career.fishing!=='crab';$('fishery').value=state.career.fishing;$('fishery').querySelector('[value=salmon]').disabled=!stats.salmon;$('fishery').disabled=supportOnly||!!state.deckJob||isTowedNet(state.nets[0]);for(const [id,key,label] of [['auto-deploy','autoDeploy','AUTO SET'],['auto-haul','autoHaul','AUTO HAUL'],['intelligent-auto-set','intelligentAutoSet','INTELLIGENT AUTO SET']]){const b=$(id),unlocked=!!skillRank(state.career,key)&&(key!=='intelligentAutoSet'||state.career[key]||!!(state.career.parts.sonar&&skillRank(state.career,'autoDeploy')));b.disabled=supportOnly||!unlocked||state.career.fishing!=='crab';b.textContent=`${label} · ${!unlocked?'LOCKED':state.career[key]?((key==='autoHaul'&&state.autoHaulSlowing||key!=='autoHaul'&&state.autoSetSlowing)?(skillRank(state.career,'maxSpeedHauling')?'12.5 KN LIMIT':skillRank(state.career,'highSpeedHaul')?'6.5 KN LIMIT':'4.5 KN LIMIT'):'ON'):'OFF'}`;b.setAttribute('aria-pressed',String(state.career[key]));}$('dock-status').textContent=servicePort?translateText(serviceMooring?'Fuel and repairs only. Catch stays aboard.':'Dock for fuel and repairs. No catch unloading.') :ready?`You are in the service area. Balance ${money(state.money)}.`:`${Math.round(distance(state,nearestServiceQuay(state)))} meters to harbor. Slow below 2 knots for service.`;
 for(const b of document.querySelectorAll('[data-service]')){b.disabled=!ready||!!(servicePort&&!serviceMooring);b.querySelector('small').textContent=b.dataset.service==='fuel'?`${(energyPrice(stats)*stats.serviceCost).toFixed(2)} kr / ${stats.powertrain==='electric'?'kWh':'liter'} · fill to ${stats.tank} ${stats.powertrain==='electric'?'kWh':'L'}`:`${Math.round(160*stats.serviceCost)} kr / percentage point`;}$('sell').textContent=translateText(servicePort?'DOCK FOR SERVICES':'DOCK & UNLOAD CATCH');$('sell').disabled=!ready||serviceMooring;const mayUndock=canUndock(state);$('undock').disabled=!mayUndock;$('undock-quick').hidden=false;$('undock-quick').disabled=!mayUndock;$('undock-quick').title=mayUndock?'Cast off and move clear of the quay.':state.deckJob?'Finish the deck operation first.':Math.abs(state.speed)>=1?'Slow below 2 knots to undock.':'Available alongside the service quay.';
 const upgrades=ownedUpgrades(state),signature=JSON.stringify(upgrades)+getLanguage();if(signature!==ownedSignature){ownedSignature=signature;for(const [id,items] of [['owned-skills',upgrades.skills],['owned-parts',[...upgrades.parts,...upgrades.legacy]]]){const host=$(id);host.replaceChildren();if(!items.length){const p=document.createElement('p');p.textContent='None purchased yet';host.append(p);}for(const item of items){const p=document.createElement('p'),name=document.createElement('span'),rank=document.createElement('b');name.textContent=item.name;rank.textContent=item.rank+' / '+(item.maxRank??(upgrades.legacy.includes(item)?3:5));p.title=item.description||'';p.append(name,rank);host.append(p);}}}
 const iceNotice=$('drift-ice'),nearbyIce=localIce().some(f=>Math.hypot(f.x-state.x,f.y-state.y)-f.radius<360);
 iceNotice.hidden=!nearbyIce;
 if(nearbyIce)iceNotice.textContent=translateText('DRIFT ICE NEARBY');
 if(state.message!==lastMessage){$('toast').textContent=state.message;lastMessage=state.message;toastAge=0;}$('toast').style.opacity=toastAge<9?'1':'0';
 if(!saveAvailable){$('renderer').textContent='SAVING OFF';$('renderer').title='The browser does not allow local saving.';}
 drawChart();document.documentElement.lang=getLanguage();localizeTree(document.body);
}
let stormSignature='';
function refreshStormService(stats){
 const condition=$('crab-condition'),row=$('crab-condition-row');
 if(condition&&row){
  const quality=crabCondition(state);row.hidden=!state.cargo;condition.textContent=Math.round(quality*100)+'%';
  condition.dataset.low=String(quality<.8);
 }
 const aboard=$('storm-systems'),port=$('storm-service');if(!aboard||!port)return;
 const systems=Object.entries(STORM_SYSTEMS).map(([key,{name}])=>({key,name,stage:systemStage(state,key),price:systemServiceCost(state,key,stats.serviceCost),patch:canPatchDamage(state,key)}));
 const docked=!!state.moored&&!state.deckJob&&!state.tow&&!state.overboard&&nearPort(state)&&Math.abs(state.speed)<=1,signature=JSON.stringify([systems,docked,systems.map(x=>state.money>=x.price),getLanguage()]);
 if(signature===stormSignature)return;stormSignature=signature;
 const repair=state.deckJob?.kind==='damageRepair';
 aboard.hidden=!systems.some(x=>x.stage);port.hidden=!systems.some(x=>x.price);aboard.replaceChildren();port.replaceChildren();
 for(const x of systems){
  if(x.stage){
   const line=document.createElement('div'),label=document.createElement('span');line.dataset.stage=x.stage;
   const stateText=x.stage==='patched'?(x.key==='engine'?(state.systemDamage.engine.assisted?'PATCHED · MAX 8 KN':'PATCHED · MAX 5 KN'):'TEMPORARILY PATCHED'):x.stage==='failed'?'FAILED':'STORM WEAR · SERVICE ADVISED';
   if(x.stage==='warning')label.title=translateText('Wear from earlier heavy seas remains until repaired in port.');
   label.textContent=translateText(x.name)+' · '+translateText(stateText);line.append(label);
   if(x.stage==='failed'&&!repair&&(!docked||state.money<x.price)){
    const button=document.createElement('button');button.textContent='TEMPORARY REPAIR';button.type='button';button.disabled=!x.patch;
    button.onclick=()=>{if(beginDamageRepair(state,x.key)){state.paused=false;save();updateUI();}};
    line.append(button);
   }
   aboard.append(line);
  }
  if(x.price){
   const button=document.createElement('button'),entry=document.createElement('span'),price=document.createElement('small');button.type='button';
   entry.textContent=translateText(x.name);price.textContent=translateText('PERMANENT REPAIR')+' · '+money(x.price);
   entry.append(price);button.append(entry);button.disabled=!canRepairVesselSystem(state,x.price);
   button.onclick=()=>{if(repairVesselSystem(state,x.key)){save();updateUI();}};
   port.append(button);
  }
 }
}
function drawDriftHint(screen,pot){
 const angle=pot.drift.bearing*Math.PI/4-Math.PI/2,dx=Math.cos(angle),dy=Math.sin(angle),size=22*chartDpr;
 map.save();map.strokeStyle='#ffcf8c';map.fillStyle='#ffcf8c';map.lineWidth=1.5*chartDpr;
 map.setLineDash([3,3]);map.beginPath();map.moveTo(screen.x,screen.y);map.lineTo(screen.x+dx*size,screen.y+dy*size);map.stroke();map.setLineDash([]);
 for(const side of [-1,1]){map.beginPath();map.moveTo(screen.x+dx*size,screen.y+dy*size);map.lineTo(screen.x+dx*(size-5*chartDpr)+side*dy*4*chartDpr,screen.y+dy*(size-5*chartDpr)-side*dx*4*chartDpr);map.stroke();}
 chartFont();map.fillText(pot.id+' · '+translateText('DRIFT')+' '+driftCompass(pot),screen.x+5*chartDpr,screen.y-6*chartDpr);map.restore();
}
const groundReports=$('ground-reports'),groundSort=$('ground-sort'),crabCountdown=$('crab-market-countdown');
groundReports.closest('details').addEventListener('toggle',drawGroundReports);
groundSort.addEventListener('change',()=>{drawGroundReports();groundReports.scrollTop=0;});
function drawGroundReports(){
 if(!groundReports.closest('details').open)return;
 const language=getLanguage(),stats=vesselStats(state),weather=conditions(state),hour=watchHour();
 const remaining=Math.floor(crabMarketHoursRemaining(crabMarketClockHour(state))),days=Math.floor(remaining/24),hours=remaining%24;
 const countdown=language==='sv'
  ? `Nästa krabbprisändring: ${days?days+' d ':''}${remaining?hours:'< 1'} tim`
  : `Next crab price change: ${days?days+'d ':''}${remaining?hours:'< 1'}h`;
 if(crabCountdown&&crabCountdown.textContent!==countdown)crabCountdown.textContent=countdown;
 const rows=groundsAt(hour).map(ground=>{
  const salmon=salmonMarket(ground),pressure=groundFishingPressure(state,ground);
  return {ground,pressure,salmonName:salmon[language],salmonPrice:salmon.price,
   crabPrice:crabGroundQuote(state,ground,stats.priceBonus),
   crab:groundReport(ground,'crab',Math.max(1,skillRank(state.career,'crab')||0),hour,pressure),
   salmon:groundReport(ground,'salmon',Math.max(1,skillRank(state.career,'salmon')||0),hour)};
 });
 const buttons=new Map([...groundReports.children].map(b=>[b.dataset.groundId,b]));
 const focused=document.activeElement;
 let next=groundReports.firstElementChild;
 for(const {ground,crab,salmon,salmonName,crabPrice,salmonPrice,pressure} of sortGroundReports(rows,groundSort.value)){
  let button=buttons.get(String(ground.id));
  if(!button){
   button=document.createElement('button');
   button.type='button';button.dataset.groundId=ground.id;
   button.addEventListener('click',()=>{
    const current=groundsAt(watchHour()).find(g=>String(g.id)===button.dataset.groundId);
    if(!current)return;
    chartView.follow=false;chartView.x=current.x;chartView.y=current.y;
    chartView.scale=Math.min(chart.width/(current.rx*3),chart.height/(current.ry*3));
    drawChart();chart.scrollIntoView({block:'nearest'});
   });
  }
  if(button!==next)groundReports.insertBefore(button,next);
  next=button.nextElementSibling;
  const fuel=fuelToGround(state,ground,stats,weather);
  const units=stats.powertrain==='electric'?'kWh':'L';
  const estimate=fuel===null?'':` · ≈${Math.ceil(fuel).toLocaleString(language==='sv'?'sv-SE':'en-US')} ${units} ${language==='sv'?'fågelvägen':'direct'}`;
  const depleted=Math.round((1-pressure)*100),stock=depleted>0?` · ${language==='sv'?'Fisketryck':'Fishing pressure'} −${depleted}%`:'';
  const text=`${ground.name} · ${crabSpeciesName(ground.species,language)} ${crab.low}–${crab.high}% · ${formatMoney(crabPrice,language)}/kg${stock}\n${salmonName} ${salmon.low}–${salmon.high}% · ${formatMoney(Math.round(salmonPrice),language)}/kg${estimate}`;
  if(button.textContent!==text)button.textContent=text;
 }
 if(focused!==document.activeElement&&groundReports.contains(focused))focused.focus({preventScroll:true});
}
function drawChart(){
 drawGroundReports();
 $('chart-focus-pots').disabled=!state.pots.length;updateChartFollow(chartView,state);$('chart-center').setAttribute('aria-pressed',String(chartView.follow));
 const cw=chart.width,ch=chart.height,scale=chartView.scale,point=(x,y)=>chartPoint(chartView,x,y,cw,ch);map.fillStyle='#11272e';map.fillRect(0,0,cw,ch);map.strokeStyle='#28424a';map.lineWidth=.5;const spacing=scale>.25?100:scale>.02?1000:scale>.001?10000:scale>.0002?100000:500000,lo=chartWorld(chartView,0,0,cw,ch),hi=chartWorld(chartView,cw,ch,cw,ch);
 for(let x=Math.floor(lo.x/spacing)*spacing;x<hi.x;x+=spacing){const p=point(x,0);map.beginPath();map.moveTo(p.x,0);map.lineTo(p.x,ch);map.stroke();}for(let y=Math.floor(lo.y/spacing)*spacing;y<hi.y;y+=spacing){const p=point(0,y);map.beginPath();map.moveTo(0,p.y);map.lineTo(cw,p.y);map.stroke();}
 map.fillStyle='#34433a';map.strokeStyle='#729082';map.lineWidth=.7;drawCoastLand(map,point,land=>land.left<=hi.x&&land.right>=lo.x&&land.top<=hi.y&&land.bottom>=lo.y);
 const nw=point(WORLD_BOUNDS.left,WORLD_BOUNDS.top),se=point(WORLD_BOUNDS.right,WORLD_BOUNDS.bottom);map.strokeStyle='#8ba6a066';map.setLineDash([5,5]);map.strokeRect(nw.x,nw.y,se.x-nw.x,se.y-nw.y);map.setLineDash([]);
 for(const place of PLACES){if(place.name==='Dutch Harbor')continue;if(scale<.0004&&['Unalaska','Amaknak Island','Unalaska Island','Akutan','Akutan Island','Unimak Island'].includes(place.name))continue;if(scale>.001&&place.name!=='Dutch Harbor'&&Math.hypot(place.x-state.x,place.y-state.y)>20000)continue;const p=point(place.x,place.y);if(p.x<0||p.x>cw||p.y<0||p.y>ch)continue;map.fillStyle='#afc1b3';chartFont();map.fillText(translateText(place.name),p.x+4,p.y-4);}
 const groundLabels=[];map.save();clipChartWater(map,point,cw,ch);for(const g of groundsAt(watchHour())){const p=point(g.x,g.y);map.strokeStyle=CRAB_SPECIES[g.species].color+'99';map.setLineDash([3,4]);map.beginPath();map.ellipse(p.x,p.y,g.rx*scale,g.ry*scale,g.angle,0,Math.PI*2);map.fillStyle=CRAB_SPECIES[g.species].color+'18';map.fill();map.stroke();map.setLineDash([]);if(g.rx*scale<8){map.fillStyle=CRAB_SPECIES[g.species].color;map.beginPath();map.arc(p.x,p.y,2,0,Math.PI*2);map.fill();}drawGroundMotion(map,p,groundMotion(g,skillRank(state.career,'crab'),watchHour()));map.fillStyle='#b5d4c5';const fs=$('chart-dialog').open?(smallFont?11:14):(smallFont?9:11);chartFont(fs,fs);const reports=groundForecast(g),species=scale>.003?crabSpeciesName(g.species,getLanguage()):'',lines=[g.name,reports,species].filter(Boolean),lh=(fs+3)*chartDpr;const label={x:p.x-22*chartDpr,y:p.y-lh,w:Math.max(...lines.map(line=>map.measureText(translateText(line)).width))+8*chartDpr,h:lines.length*lh+2*chartDpr};if(g.rx*scale>=18&&!groundLabels.some(r=>label.x<r.x+r.w&&label.x+label.w>r.x&&label.y<r.y+r.h&&label.y+label.h>r.y)){groundLabels.push(label);for(const [i,line] of lines.entries())map.fillText(line,label.x,p.y+i*lh);}}map.restore();
 fishingChart.draw(map,point,scale,cw,ch,chartDpr,chartFont);
 drawIceMap(map,point,scale,true);
 const charter=activeVoyage(state),target=charter?.target||state.auctionSight?.approach;
 if(target&&Number.isFinite(target.x)&&Number.isFinite(target.y)){
  const p=point(target.x,target.y),via=Array.isArray(charter.via)?charter.via:[];
  map.save();map.strokeStyle='#e2ba76';map.fillStyle='#ffe0a2';map.lineWidth=1.3*chartDpr;map.setLineDash([5,4]);
  for(const marker of charter?.markers??[]){
   if(!Number.isFinite(marker.x)||!Number.isFinite(marker.y))continue;
   const at=point(marker.x,marker.y);map.beginPath();map.arc(at.x,at.y,5*chartDpr,0,Math.PI*2);map.stroke();
  }
  if(via.length){map.beginPath();for(const [i,v] of [...via,target].entries()){const at=point(v.x,v.y);if(i)map.lineTo(at.x,at.y);else map.moveTo(at.x,at.y);}map.stroke();}
  if(p.x>-20&&p.y>-20&&p.x<cw+20&&p.y<ch+20){map.beginPath();map.arc(p.x,p.y,Math.max(8*chartDpr,(target.radius||0)*scale),0,Math.PI*2);map.stroke();chartFont();map.fillText(charterText(target.label||'Contract',target.labelSv||target.label||'Kontrakt'),p.x+12*chartDpr,p.y-7*chartDpr);}
  map.restore();
 }

 const secret=state.seaFinds?.ground,foundBuoy=spottedSeaBuoy(state);
 if(secret||foundBuoy){map.save();map.strokeStyle='#7edce1';map.fillStyle='#cef7f2';chartFont();
  if(secret){const p=point(secret.x,secret.y);map.setLineDash([4,3]);map.beginPath();map.arc(p.x,p.y,Math.max(7*chartDpr,SECRET_RADIUS*scale),0,Math.PI*2);map.stroke();map.setLineDash([]);map.fillText(translateText('SECRET CRAB GROUND')+' · '+formatMoney(SECRET_RATE)+'/kg',p.x+9*chartDpr,p.y-7*chartDpr);}
  if(foundBuoy){const p=point(foundBuoy.x,foundBuoy.y);map.beginPath();map.moveTo(p.x,p.y-4);map.lineTo(p.x+4,p.y);map.lineTo(p.x,p.y+4);map.lineTo(p.x-4,p.y);map.closePath();map.fill();if(scale>.04)map.fillText(translateText('BLINKING BUOY'),p.x+7,p.y-6);}
  map.restore();
 }
 for(const quay of SERVICE_ONLY_QUAYS){
  const approach=serviceApproach(quay),marker=point(approach.x,approach.y);
  if(scale>.02){
   const deck=point(quay.x,quay.y);
   map.strokeStyle='#efb7638c';map.beginPath();map.moveTo(deck.x,deck.y);map.lineTo(marker.x,marker.y);map.stroke();
  }
  map.fillStyle='#efb763';map.fillRect(marker.x-3,marker.y-3,6,6);
  chartFont();map.fillText(quay.chartName+' · '+translateText('FUEL & REPAIRS'),marker.x+7,marker.y+3);
 }
 for(const quay of PORT_QUAYS){const port=point(quay.x,quay.y);map.fillStyle='#d8d9c8';map.fillRect(port.x-3,port.y-3,6,6);chartFont(11,7);map.fillText((quay.name||'Dutch Harbor').toUpperCase(),port.x-28,port.y+13);}
 for(const row of longwakeGroups(state.pots)){
  map.save();map.strokeStyle='#7edce1';map.setLineDash([5,4]);map.lineWidth=1.5;map.beginPath();
  row.forEach((pot,i)=>{const p=point(pot.x,pot.y);if(i)map.lineTo(p.x,p.y);else map.moveTo(p.x,p.y);});map.stroke();map.restore();
 }
 const lineEnds=longwakeEndpointIds(state.pots);
 for(const pot of state.pots){const known=potChartPoint(pot),p=point(known.x,known.y);
  if(pot.longwake){
   map.save();map.fillStyle='#7edce1';
   if(lineEnds.has(pot.id)){map.fillRect(p.x-3,p.y-3,6,6);chartFont();map.fillText(translateText('LINE')+' '+pot.longwake.id,p.x+7,p.y-6);}
   else{map.beginPath();map.arc(p.x,p.y,2,0,Math.PI*2);map.fill();}
   map.restore();continue;
  }
  if(unlocatedPot(pot)){drawDriftHint(p,pot);continue;}const ready=distance(state,pot)<POT_RANGE&&workingSide(state,pot);map.strokeStyle=ready?'#9dd7ae':'#e4ac6477';map.beginPath();map.arc(p.x,p.y,POT_RANGE*scale,0,Math.PI*2);map.stroke();map.fillStyle=pot.volkov?'#c5a5ef':ready?'#9dd7ae':'#e4ac64';map.beginPath();map.arc(p.x,p.y,pot.volkov?3.5:2.5,0,Math.PI*2);map.fill();if(scale>.12){chartFont();map.fillText((pot.volkov?'V':'')+pot.id,p.x+5,p.y-5);}}
 for(const fleet of [...state.career.fleet,...(state.remotePlayers||[])]){map.fillStyle=fleet.color;map.strokeStyle=fleet.color;for(const pot of fleet.pots){const known=potChartPoint(pot),p=point(known.x,known.y);map.beginPath();map.arc(p.x,p.y,2,0,Math.PI*2);map.fill();}const p=point(fleet.x,fleet.y);map.save();map.translate(p.x,p.y);map.rotate(fleet.heading);map.beginPath();map.moveTo(6,0);map.lineTo(-4,-3);map.lineTo(-4,3);map.closePath();map.fill();map.restore();if(scale>.08){chartFont();map.fillText(fleet.name,p.x+7,p.y-5);}}
 for(const net of state.nets){const p=point(net.x,net.y);map.strokeStyle='#b3dec7';map.lineWidth=3;map.beginPath();map.moveTo(p.x-8,p.y);map.lineTo(p.x+8,p.y);map.stroke();map.lineWidth=1;chartFont();map.fillStyle='#b3dec7';map.fillText('SALMON NET',p.x+10,p.y);}

 const boat=point(state.x,state.y),remaining=remainingWaypoints(state.autopilot);
 const scanRange=state.sonarAutolog?sonarRadius(state):0;
 drawSonarRange(map,boat,scanRange,scale,chartDpr);
 if(state.autopilot){const nav=state.autopilot;map.strokeStyle='#e4ac64';map.setLineDash([4,4]);map.beginPath();map.moveTo(boat.x,boat.y);for(const node of (nav.route||[nav]).slice(nav.index||0)){const p=point(node.x,node.y);map.lineTo(p.x,p.y);}map.stroke();map.setLineDash([]);for(const [i,node] of remaining.entries()){const p=point(node.x,node.y);map.fillStyle='#11272e';map.beginPath();map.arc(p.x,p.y,9*chartDpr,0,Math.PI*2);map.fill();map.stroke();map.fillStyle='#f0c58a';chartFont(11,9);map.textAlign='center';map.fillText(String(i+1),p.x,p.y+4*chartDpr);map.textAlign='start';}}

 map.save();map.translate(boat.x,boat.y);map.rotate(state.heading);map.fillStyle='#f0be7c';map.beginPath();map.moveTo(7,0);map.lineTo(-5,-4);map.lineTo(-3,0);map.lineTo(-5,4);map.closePath();map.fill();map.restore();map.fillStyle='#9db3b3';chartFont(11,9);map.fillText('N ↑',cw-27*chartDpr,17*chartDpr);chart.setAttribute('aria-label',`Chart: ${vesselStats(state).name}; ${scanRange?translateText('Sonar Autolog range')+' '+scanRange+' m; ':''}${secret?translateText('SECRET CRAB GROUND')+'; ':''}${foundBuoy?translateText('BLINKING BUOY')+'; ':''}${state.pots.length} own pots; ${state.career.fleet.map(b=>`${b.name} ${Math.round(b.x)}, ${Math.round(b.y)}, ${b.pots.length} fleet pots`).join('; ')||'no hired vessels'}`);
 for(const ship of nearbyCruiseTraffic(state,9500)){
  const p=point(ship.x,ship.y);
  if(p.x<0||p.y<0||p.x>cw||p.y>ch)continue;
  map.fillStyle='#dadbc9';map.beginPath();map.arc(p.x,p.y,Math.max(2,chartDpr*2.5),0,2*Math.PI);map.fill();
  if(scale>.02){chartFont();map.fillText(ship.name,p.x+5*chartDpr,p.y-4*chartDpr);}
 }
 const opgContact=visibleOpg(state);if(opgContact){const p=point(opgContact.x,opgContact.y);map.fillStyle='#f7b76e';map.beginPath();map.arc(p.x,p.y,3*chartDpr,0,2*Math.PI);map.fill();chartFont();map.fillText('OPG',p.x+5*chartDpr,p.y-4*chartDpr);}
 $('chart-status').textContent=state.tow?'SCROLL: ZOOM · DRAG: PAN':planningWaypoint?'PLANNING ROUTE…':state.autopilot?`AUTOPILOT · ${remaining.length} WAYPOINTS · ${Math.round(distance(state,state.autopilot))} M TO DESTINATION`:`SCROLL: ZOOM · DRAG: PAN · RIGHT CLICK: AP`;$('ap-cancel').disabled=!!state.tow||(!state.autopilot&&!planningWaypoint);$('time-to-waypoint').disabled=!!state.tow||!!state.opgVessel||(!state.autopilot&&!waypointTravel);$('time-to-waypoint').textContent=waypointTravel?'CANCEL TRAVEL':'SKIP TO WAYPOINT';map.fillStyle='#9db3b3';chartFont(11,7);const bar=Math.min(70,cw/3),meters=Math.round(bar/scale);map.fillRect(10,ch-12,bar,1);map.fillText(meters>=1852?`${(meters/1852).toFixed(1)} NM`:`${meters} M`,10,ch-17);
}
function drawHarbor(){ctx.fillStyle='#34433a';ctx.strokeStyle='#729082';drawCoastLand(ctx,pos);}
function drawGrounds(){ctx.save();clipChartWater(ctx,pos,width,height);for(const g of groundsAt(watchHour())){const p=pos(g.x,g.y);if(p.x< -200||p.x>width+200||p.y< -200||p.y>height+200)continue;ctx.save();ctx.strokeStyle='#8db8a626';ctx.setLineDash([3,15]);ctx.beginPath();ctx.ellipse(p.x,p.y,g.rx*view.scale,g.ry*view.scale,g.angle,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#b8d0bd77';ctx.textAlign='center';ctx.font=smallFont?'9px monospace':'12px monospace';ctx.fillText(g.name,p.x,p.y);drawGroundMotion(ctx,p,groundMotion(g,skillRank(state.career,'crab'),watchHour()));ctx.restore();}ctx.restore();}
const fillSensorReadings=new WeakMap();
function drawPotFill(pot,x,y){
 if(!pot.fillSensor)return;
 const time=Math.floor(state.hour*10)+'/'+(pot.crawler?'moving':pot.setAt);
 let read=fillSensorReadings.get(pot);
 if(read?.time!==time){
  const max=potCapacity(pot),kg=predictedPotCatch(state,pot);
  read={time,label:kg+' / '+max+' KG · '+Math.round(kg/max*100)+'%'};
  fillSensorReadings.set(pot,read);
 }
 ctx.save();ctx.fillStyle='#b8f5e1';ctx.font=smallFont?'9px monospace':'11px monospace';
 const width=ctx.measureText(read.label).width;
 ctx.fillStyle='#102b32eb';ctx.fillRect(x-4,y-10,width+8,15);
 ctx.fillStyle='#b8f5e1';ctx.fillText(read.label,x,y);ctx.restore();
}
function drawPots(t){for(const pot of longwakeBuoys(state.pots)){if(unlocatedPot(pot))continue;const p=pos(pot.x,pot.y);ctx.save();ctx.translate(p.x,p.y+Math.sin(t*2+pot.id)*2);ctx.save();ctx.strokeStyle=distance(state,pot)<POT_RANGE?'#a8dcb7aa':'#e4ac6455';ctx.setLineDash([5,6]);ctx.beginPath();ctx.arc(0,0,POT_RANGE*view.scale,0,Math.PI*2);ctx.stroke();ctx.restore();ctx.strokeStyle='#cdbd9b66';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-12,20);ctx.stroke();ctx.shadowBlur=8;ctx.shadowColor='#edb56d66';const style=buoyStyle(pot.buoyStyle);ctx.fillStyle=style?.color||(pot.volkov?'#c5a5ef':'#e5a352');ctx.beginPath();if(style?.shape==='diamond'||style?.shape==='cone'){ctx.moveTo(0,-8);ctx.lineTo(7,2);ctx.lineTo(0,7);ctx.lineTo(-7,2);ctx.closePath();}else if(style?.shape==='barrel'||style?.shape==='tower'){ctx.rect(-5,-7,10,14);}else ctx.ellipse(0,0,style?.shape==='cat'?8:5,style?.shape==='orb'?5:8,Math.sin(t)*.1,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#f2e4bf';ctx.fillRect(-3,-2,6,3);ctx.fillStyle='#d3d9c8';ctx.font='8px monospace';ctx.fillText(`${pot.volkov?translateText('VOLKOV POT')+' ':''}${String(pot.id).padStart(2,'0')} · ${(state.hour-pot.setAt).toFixed(1)} h · ${translateText(pot.crawler?'Crawler moving':potSoakStage(state.hour-pot.setAt,pot))}`,10,-5);drawPotFill(pot,10,10);ctx.restore();}}
function drawIceMap(context,projectPoint,scale,isChart=false){
 const near=localIce();
 if(!near.length)return;
 context.save();context.strokeStyle='#7cb5cc';context.fillStyle=isChart?'#a4d5e0bb':'#b8d7e1';context.lineWidth=1;
 for(const floe of near){
  context.beginPath();
  if(isChart&&floe.radius*scale<2.8){
   if(scale<.002)continue;
   const p=projectPoint(floe.x,floe.y),r=2.8*chartDpr;
   context.moveTo(p.x,p.y-r);context.lineTo(p.x+r,p.y);context.lineTo(p.x,p.y+r);context.lineTo(p.x-r,p.y);
  }else{
   for(const [i,p] of icePolygon(floe).entries()){
    const q=projectPoint(p.x,p.y);
    if(i)context.lineTo(q.x,q.y);else context.moveTo(q.x,q.y);
   }
  }
  context.closePath();context.fill();context.stroke();
 }
 context.restore();
}
const localIce=()=>started?seaIceNear({x:state.x,y:state.y,hour:iceHour(state),radius:740}):[];
function drawWakeFallback(){for(const p of wake.points){const screen=pos(p.x,p.z),age=wake.time-p.born;ctx.save();ctx.translate(screen.x,screen.y);ctx.rotate(p.heading);ctx.strokeStyle=`rgba(190,215,217,${Math.max(0,1-age/42)*.2})`;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,10+age*.4,4+age*.6,0,0,Math.PI*2);ctx.stroke();ctx.restore();}}
function boatPath(){ctx.beginPath();ctx.moveTo(54,0);ctx.bezierCurveTo(43,-10,31,-15,13,-16);ctx.lineTo(-49,-16);ctx.lineTo(-55,-11);ctx.lineTo(-55,11);ctx.lineTo(-49,16);ctx.lineTo(13,16);ctx.bezierCurveTo(31,15,43,10,54,0);ctx.closePath();}
function drawOpgFallback(w){
 const b=visibleOpg(state);
 if(!b)return;
 const d=distance(state,b),a=rivalReveal(d,w).hull*clamp((1630-d)/240,0,1);
 if(a<=.005)return;
 const p=pos(b.x,b.y),k=view.scale;
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(b.heading);ctx.scale(k,k);ctx.globalAlpha=a;ctx.fillStyle='#206467';ctx.strokeStyle='#c9d5c6';ctx.lineWidth=.55;
 ctx.beginPath();ctx.moveTo(9.5,0);ctx.quadraticCurveTo(6,3,2,3);ctx.lineTo(-8.9,2.7);ctx.lineTo(-8.9,-2.7);ctx.lineTo(2,-3);ctx.quadraticCurveTo(6,-3,9.5,0);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle='#d5dad0';ctx.fillRect(-2.8,-1.9,7.3,3.8);ctx.fillStyle='#2c7474';ctx.fillRect(.3,-1.7,4.0,3.4);ctx.restore();
 ctx.save();ctx.globalAlpha=a;ctx.fillStyle='#f3dba9';ctx.font='12px monospace';ctx.fillText(b.name,p.x+15,p.y-15);ctx.restore();
}
function drawFleetFallback(w){
 drawOpgFallback(w);
 for(const ship of nearbyCruiseTraffic(state)){
  const p=pos(ship.x,ship.y),k=view.scale;
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(ship.heading);ctx.scale(k,k);ctx.globalAlpha=ship.opacity;
  ctx.fillStyle='#dedbd4';ctx.strokeStyle='#2c4550';ctx.lineWidth=1;
  const h=ship.length/2,b=ship.beam/2;
  ctx.beginPath();ctx.moveTo(h,0);ctx.quadraticCurveTo(h*.85,b,h*.45,b);ctx.lineTo(-h*.88,b);ctx.quadraticCurveTo(-h,0,-h*.88,-b);ctx.lineTo(h*.45,-b);ctx.quadraticCurveTo(h*.85,-b,h,0);ctx.fill();ctx.stroke();
  ctx.fillStyle='#334a52';ctx.fillRect(-h*.69,-b*.61,h*1.35,b*1.22);
  ctx.fillStyle='#e3ded2';ctx.fillRect(-h*.59,-b*.41,h*1.15,b*.82);
  ctx.restore();
 }
 for(const v of visibleFleet(state)){
  const b=v.boat,reveal=b.rival?rivalReveal(distance(state,b),w):null;
  if(v.visible&&(!reveal||reveal.hull>0)){
   const p=pos(b.x,b.y);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(b.heading);
   if(reveal){ctx.scale(b.length/24,b.beam/7.6);ctx.globalAlpha=reveal.hull;}
   ctx.fillStyle=b.color||'#70c9df';ctx.strokeStyle=b.rival?'#62656b':'#d8e3dc';
   ctx.beginPath();ctx.moveTo(17*view.scale,0);ctx.lineTo(8*view.scale,4*view.scale);
   ctx.lineTo(-12*view.scale,4*view.scale);ctx.lineTo(-12*view.scale,-4*view.scale);
   ctx.lineTo(8*view.scale,-4*view.scale);ctx.closePath();ctx.fill();ctx.stroke();
   if(reveal?.lamps>0){
    ctx.globalAlpha=reveal.lamps*.8;ctx.fillStyle='#ffcb85';
    ctx.fillRect(1*view.scale,-2.5*view.scale,1.4*view.scale,view.scale);
    ctx.fillRect(1*view.scale,1.5*view.scale,1.4*view.scale,view.scale);
   }
   ctx.restore();
   if(reveal){
    const a=Math.cos(b.heading),z=Math.sin(b.heading);
    for(let n=0;n<12;n++){
     const q=(n/12+clock*.12)%1;ctx.beginPath();
     ctx.fillStyle=`rgba(12,13,16,${(1-q)*.65*reveal.hull})`;
     ctx.arc(p.x-a*q*47+Math.sin(q*15)*5,p.y-z*q*47-q*24,(4+q*15)*view.scale,0,Math.PI*2);ctx.fill();
    }
   }
  }
  for(const pot of v.pots){const p=pos(pot.x,pot.y);ctx.fillStyle=b.color||'#70c9df';ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fill();}
 }
}
function drawTowedNetFallback(){
 const stats=vesselStats(state),pose=towedNetPose(state,stats);
 if(!pose)return;
 const boat=pos(state.x,state.y),a=state.heading,scale=view.scale;
 ctx.save();ctx.translate(boat.x,boat.y);ctx.rotate(a);
 if(pose.spread>.02){
  ctx.translate(-(stats.length*.5+25)*scale*pose.spread,0);ctx.scale(scale*pose.spread,scale*pose.spread);
  ctx.strokeStyle='#b7a66c';ctx.lineWidth=.65;
  ctx.beginPath();ctx.moveTo(stats.length*.5+20,0);ctx.lineTo(0,-4);ctx.lineTo(-18,-.8);ctx.lineTo(-18,.8);ctx.lineTo(0,4);ctx.lineTo(stats.length*.5+20,0);
  for(let i=0;i<=6;i++){const y=4-3.2*i/6;ctx.moveTo(-3*i,-y);ctx.lineTo(-3*i,y);}
  for(let i=-4;i<=4;i++){ctx.moveTo(0,i);ctx.lineTo(-18,i*.2);}ctx.stroke();
 }
 ctx.restore();if(!pose.bag)return;
 ctx.save();ctx.translate(boat.x,boat.y);ctx.rotate(a);
 const x=pose.position[0]*stats.length/24*deckSign(stats)*scale,y=pose.position[2]*stats.beam/7.6*scale;
 ctx.strokeStyle='#dcc07c';ctx.beginPath();ctx.ellipse(x,y,2.1*scale,1.2*scale,0,0,Math.PI*2);ctx.stroke();
 const count=Math.min(18,Math.ceil(pose.fishKg/20));
 ctx.fillStyle='#dce7df';
 for(let i=0;i<count;i++){const u=pose.spill*1.6-i/Math.max(1,count)*.6;if(u>=1)continue;ctx.beginPath();ctx.ellipse(x+Math.cos(i*2.13)*scale,y+Math.sin(i*2.4)*scale-u*scale,1.05*scale,.27*scale,i,0,Math.PI*2);ctx.fill();}
 ctx.restore();
}
function markHullDamage(casualty){
 const side=Math.sign(casualty);
 ctx.globalAlpha=Math.abs(casualty)*.86;
 ctx.strokeStyle='#2e2925';ctx.lineWidth=2;ctx.beginPath();
 ctx.moveTo(-26,side*13);ctx.lineTo(-13,side*14);ctx.lineTo(-9,side*12);ctx.lineTo(5,side*13);ctx.stroke();
 ctx.strokeStyle='#9b8c76';ctx.lineWidth=.8;ctx.beginPath();
 ctx.moveTo(-18,side*12);ctx.lineTo(-9,side*11);ctx.lineTo(-4,side*12);ctx.stroke();
 ctx.globalAlpha=1;
}
function drawBoat(w,t){
 const p=pos(state.x,state.y),scale=width<760?1:1.2;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(state.heading);const bob=Math.sin(t*1.4)*w.waves*.014;const casualty=hullCondition(state);ctx.scale(scale,scale*(1+bob-Math.abs(casualty)*.064));
 const design=vesselStats(state);
 if(design.hullStyle){
  ctx.scale(4.5*design.length/24,4.21*design.beam/7.6);
  drawFishingPlan(ctx,design,{deck:state.deck,feed:longwakeFeedPose(state,design),lights:state.lights!==false,rank:design.lightRank,pose:deckWorkPose(state.deckJob,state,design),activeSide:workingCraneSide(design.hauler,state.deckJob?.side),returnPose:side=>returningCranePose(state,design,side,state.hour)});if(casualty){ctx.scale(1/4.5,1/4.21);markHullDamage(casualty);}ctx.restore();return;
 }

 ctx.save();ctx.translate(5,7);ctx.filter='blur(5px)';ctx.fillStyle='#03141baa';boatPath();ctx.fill();ctx.restore();
 ctx.shadowBlur=6;ctx.shadowColor='#030b0e';ctx.fillStyle='#142028';boatPath();ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#8c9590';ctx.lineWidth=1;ctx.stroke();ctx.save();ctx.scale(.92,.83);boatPath();ctx.fillStyle='#51594b';ctx.fill();ctx.restore();
 // Working deck: timber planks, stacks of crab pots and hydraulic hauling gear.
 ctx.strokeStyle='#273b36';ctx.lineWidth=.8;for(let i=-10;i<=10;i+=4){ctx.beginPath();ctx.moveTo(-48,i);ctx.lineTo(1,i);ctx.stroke();}
 const count=state.deck,cols=Math.max(4,Math.ceil(Math.sqrt(count*2))),rows=Math.max(3,Math.ceil(count/cols)),cw=45/cols,ch=22/rows;for(let i=0;i<count;i++){const x=-46+(i%cols)*cw,y=-11+Math.floor(i/cols)*ch;ctx.fillStyle='#635a36';ctx.fillRect(x,y,cw*.8,ch*.75);ctx.strokeStyle='#a89257';ctx.lineWidth=.7;ctx.strokeRect(x,y,cw*.8,ch*.75);ctx.beginPath();ctx.moveTo(x+cw*.4,y);ctx.lineTo(x+cw*.4,y+ch*.75);ctx.moveTo(x,y+ch*.375);ctx.lineTo(x+cw*.8,y+ch*.375);ctx.stroke();}
 ctx.fillStyle='#c6c7b7';ctx.fillRect(4,-12,25,24);ctx.fillStyle='#e0ddd0';ctx.fillRect(8,-11,24,19);ctx.fillStyle='#243f4c';ctx.fillRect(27,-9,5,16);ctx.fillRect(11,-12,12,3);ctx.fillRect(11,9,12,3);ctx.fillStyle='#a4aca2';ctx.fillRect(9,-6,13,10);ctx.strokeStyle='#6b786f';ctx.lineWidth=1;ctx.strokeRect(9,-6,13,10);
 const dual=hasDualCranes(design),workingSide=workingCraneSide(design.hauler,state.deckJob?.side);
 const pose=deckWorkPose(state.deckJob,state,design);
 for(const side of dual?[-1,1]:[workingCraneSide(design.hauler)]){
  const active=pose?.craneActive&&side===workingSide,sx=-7,sy=side*10;
  const [workX,,workZ]=(active?pose:returningCranePose(state,design,side,state.hour)??craneParkPose(design,side)).position;
  const x=workX*4,y=workZ*4.3;
  ctx.strokeStyle='#dda958';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo((sx+x)*.5,(sy+y)*.5);ctx.lineTo(x,y);ctx.stroke();
  if(active&&pose.visible){ctx.fillStyle='#635a36';ctx.fillRect(x-3,y-3,6,6);ctx.strokeStyle='#a89257';ctx.lineWidth=1;ctx.strokeRect(x-3,y-3,6,6);}
 }
 ctx.fillStyle='#c58b4e';ctx.fillRect(-5,-14,6,9);
 ctx.strokeStyle='#b1b7a4';ctx.lineWidth=.7;for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(-49,side*16);ctx.lineTo(16,side*16);ctx.lineTo(46,side*6);ctx.stroke();for(let x=-46;x<20;x+=12){ctx.beginPath();ctx.moveTo(x,side*13);ctx.lineTo(x,side*17);ctx.stroke();}}
 if(casualty)markHullDamage(casualty);
 if(state.ice>.01){
  ctx.save();boatPath();ctx.clip();
  for(let i=0;i<118;i++){
   const n=i*13.837,x=Math.sin(n*17)*54,y=Math.cos(n*9)*16,edge=Math.abs(y)/16;
   if((i*97%121)/121>state.ice*(.7+edge*.8))continue;
   const r=.6+(i%11)*.32;ctx.fillStyle=i%3?'#dbe9edc9':'#a2c2c9d5';ctx.beginPath();ctx.ellipse(x,y,r*1.85,r,Math.sin(n),0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }
 ctx.strokeStyle='#d4d6c5';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(23,0);ctx.lineTo(36,-21);ctx.stroke();ctx.strokeStyle='#657973';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(36,-21);ctx.stroke();ctx.fillStyle='#dfe1cd';ctx.fillRect(29,-23,16,2);ctx.fillStyle='#ad6243';ctx.fillRect(17,-3,4,6);
 for(const [y,color] of [[-13,'#e35e4e'],[13,'#8abb99']]){ctx.shadowBlur=10;ctx.shadowColor=color;ctx.fillStyle=color;ctx.beginPath();ctx.arc(26,y,1.5,0,Math.PI*2);ctx.fill();}ctx.shadowBlur=0;
 if(state.lights!==false){const profile=LIGHTING_PROFILES[vesselStats(state).lightRank],radius=36*profile.range;ctx.globalCompositeOperation='screen';for(const y of [-10,10]){const light=ctx.createRadialGradient(-2,y,0,-2,y,radius);light.addColorStop(0,`rgba(239,201,123,${.2*profile.intensity})`);light.addColorStop(1,'#efc97b00');ctx.fillStyle=light;ctx.fillRect(-2-radius,y-radius,radius*2,radius*2);}}ctx.restore();
}
function atmosphere(w,t){
 drawPrecipitation(ctx,w,t,width,height,quality);

 if(w.fog>.03&&!scene3D){const g=ctx.createRadialGradient(width*.5,height*.53,25,width*.5,height*.53,width*.6);g.addColorStop(0,`rgba(151,173,176,${w.fog*.03})`);g.addColorStop(1,`rgba(151,173,176,${w.fog*.66})`);ctx.fillStyle=g;ctx.fillRect(0,0,width,height);}
 if(!scene3D){ctx.fillStyle=`rgba(5,15,32,${(1-daylightAt(state.lightHour??watchHour()))*.58})`;ctx.fillRect(0,0,width,height);}
 const vignette=ctx.createRadialGradient(width*.5,height*.5,width*.1,width*.5,height*.5,width*.75);vignette.addColorStop(0,'#03151c00');vignette.addColorStop(1,'#03151c99');ctx.fillStyle=vignette;ctx.fillRect(0,0,width,height);
 if(state.paused&&started&&!$('harbor').open&&!$('career').open){ctx.fillStyle='#0b1e2733';ctx.fillRect(0,0,width,height);ctx.fillStyle='#e7d5b5';ctx.font='12px monospace';ctx.textAlign='center';ctx.fillText('PAUSED · PRESS ESC TO RESUME',width*.5,height*.35);ctx.textAlign='left';}
}
function drawReplacementOverlay(pose,t,fallback=false){
 if(!pose)return;
 const p=fallback?pos(pose.x,pose.y):scene3D.project(pose.x,pose.y,pose.height+2);
 if(fallback)p.y-=pose.height*.95;
 if(p.visible===false||p.x< -24||p.x>width+24||p.y< -24||p.y>height+24)return;
 ctx.save();
 if(fallback){
  ctx.translate(p.x,p.y);
  if(pose.crewHeight!==null){
   const below=(pose.height-pose.crewHeight)*.95;
   ctx.strokeStyle='#f4d4b7';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,4);ctx.lineTo(0,below);ctx.stroke();
   ctx.fillStyle='#ffe0a3';ctx.beginPath();ctx.arc(0,below,3,0,Math.PI*2);ctx.fill();
  }
  ctx.rotate(pose.heading);ctx.fillStyle='#e87348';ctx.strokeStyle='#301a1c';ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(0,0,9,5,0,0,Math.PI*2);ctx.moveTo(-6,-2);ctx.lineTo(-19,-2);ctx.lineTo(-20,2);ctx.lineTo(-6,2);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#bce5eb';ctx.beginPath();ctx.ellipse(5,0,3.5,2.6,0,0,Math.PI*2);ctx.fill();
  ctx.rotate(t*22);ctx.lineWidth=1.4;ctx.strokeStyle='#ece5d5';ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(14,0);ctx.moveTo(0,-14);ctx.lineTo(0,14);ctx.stroke();
  ctx.restore();ctx.save();
 }
 if(!fallback&&Math.hypot(pose.x-state.x,pose.y-state.y)>130){
  ctx.fillStyle='#ffbd88';ctx.beginPath();ctx.moveTo(p.x-3,p.y-6);ctx.lineTo(p.x,p.y-2);ctx.lineTo(p.x+3,p.y-6);ctx.closePath();ctx.fill();
 }
 const label=pose.stage==='depart'?'HELICOPTER DEPARTING':pose.stage==='lower'?'LOWERING REPLACEMENT CREW':'REPLACEMENT HELICOPTER';
 ctx.font='11px monospace';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#1d2428';ctx.fillStyle='#ffdeb3';
 ctx.strokeText(translateText(label),p.x,p.y-14);ctx.fillText(label,p.x,p.y-14);ctx.restore();
}
let wildlifeWatch=createMarineLife(),wildlifeSeason=null;
function drawWildlifeFallback(life){
 if(!life)return;
 const shape=(a,length,beam,color)=>{
  const p=pos(a.x,a.y);ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(p.x,p.y,length*view.scale,beam*view.scale,a.heading,0,Math.PI*2);ctx.fill();
 };
 if(life.kind==='otter'){
  for(const a of life.animals)if(a.rise>-.16){
   shape(a,.72,.18,'#604638');
   shape({...a,x:a.x+Math.cos(a.heading)*.52,y:a.y+Math.sin(a.heading)*.52},.14,.13,'#9a7c60');
  }
 }else{
  if(life.rise>-.9)shape(life,5.3+life.rise,1.04,'#354046');
  const x=life.x-Math.cos(life.heading)*5.5,y=life.y-Math.sin(life.heading)*5.5;
  if(life.fluke>.18)shape({x,y,heading:life.heading+Math.PI/2},2.5,.38,'#263338');
  if(life.blow>0)shape({...life,x:life.x+Math.cos(life.heading)*3.2,y:life.y+Math.sin(life.heading)*3.2},.6+life.blow,.63,`rgba(213,230,228,${life.blow*.44})`);
 }
}
function drawLightGlows(){if(state.lights===false)return;ctx.save();ctx.globalCompositeOperation='screen';for(const p of scene3D.lightPositions()){if(!p.visible)continue;const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.radius);g.addColorStop(0,p.warm?'#ffe3a0cc':'#d9edffcc');g.addColorStop(.15,p.warm?'#ffbf5a55':'#b9deff55');g.addColorStop(1,'#aaccff00');ctx.fillStyle=g;ctx.fillRect(p.x-p.radius,p.y-p.radius,p.radius*2,p.radius*2);}ctx.restore();}
function drawSeaFindLight(t,w){
 const b=spottedSeaBuoy(state);if(!b||state.deckJob?.seaFind&&jobProgress(state)>.12)return;
 const p=scene3D?scene3D.project(b.x,b.y,surfaceHeight(b.x,b.y,t,w.waves,w)+2.4):pos(b.x,b.y);
 if(p.visible===false||p.x<0||p.y<0||p.x>width||p.y>height)return;
 const flash=seaFindFlashes(t),range=distance(state,b),reveal=buoyReveal(range,w);
 if(scene3D&&!reveal.label)return;
 ctx.save();
 if(!scene3D){
  ctx.globalAlpha=flash?reveal.flash:reveal.hull;
  ctx.shadowBlur=flash?18:0;ctx.shadowColor='#9ef8ff';ctx.fillStyle=flash?'#defcff':'#509a9f';
  ctx.beginPath();ctx.arc(p.x,p.y,flash?5:3,0,Math.PI*2);ctx.fill();
 }
 ctx.globalAlpha=reveal.label;ctx.shadowBlur=0;ctx.font=smallFont?'9px monospace':'12px monospace';ctx.fillStyle='#b9ffff';
 ctx.fillText(translateText('BLINKING BUOY')+' · '+Math.round(range)+' M',p.x+10,p.y-12);ctx.restore();
}
function drawBuoyLabels(){const action=potAction(state);for(const p of longwakeBuoys(state.pots)){if(unlocatedPot(p))continue;const inRange=distance(state,p)<POT_RANGE&&workingSide(state,p),selected=p===action.pot;ctx.save();ctx.strokeStyle=inRange?'#a8dcb7aa':selected?'#e4ac6488':'#e4ac6433';ctx.lineWidth=selected?1.5:1;ctx.setLineDash(inRange?[]:[5,6]);ctx.beginPath();let first=true;for(let i=0;i<=64;i++){const a=i*Math.PI/32,q=scene3D.project(p.x+Math.cos(a)*POT_RANGE,p.y+Math.sin(a)*POT_RANGE,.15);if(!q.visible)continue;if(first){ctx.moveTo(q.x,q.y);first=false;}else ctx.lineTo(q.x,q.y);}ctx.stroke();ctx.restore();}
for(const p of longwakeBuoys(state.pots)){if(unlocatedPot(p))continue;if(state.deckJob?.kind==='haul'&&state.deckJob.potId===p.id&&jobProgress(state)>.12)continue;const screen=scene3D.project(p.x,p.y,2.7);if(!screen.visible)continue;ctx.font=smallFont?'9px monospace':'12px monospace';ctx.fillStyle=p.volkov?'#c5a5ef':'#ebcf99';ctx.fillText(`${p.volkov?translateText('VOLKOV POT'):'POT'} ${String(p.id).padStart(2,'0')} · ${Math.round(distance(state,p))} M · ${(state.hour-p.setAt).toFixed(1)} H · ${translateText(p.crawler?'Crawler moving':potSoakStage(state.hour-p.setAt,p))}`,screen.x+9,screen.y-6);drawPotFill(p,screen.x+9,screen.y+10);}}
// Let the normal harbor pilot finish casting off before jumping to the waypoint.
const canStepVoyage=()=>!waypointTravel||state.deckJob?.kind==='undock';
let backgroundLast=performance.now();
function backgroundTick(){const now=performance.now(),dt=Math.max(0,(now-backgroundLast)/1000);backgroundLast=now;if(document.hidden&&started&&!state.paused&&canStepVoyage()){let remaining=Math.min(dt,30);while(remaining>0&&!state.paused&&canStepVoyage()){const slice=Math.min(.1,remaining);clock+=advanceVoyage(state,wake,slice,timeSpeed);remaining-=slice;}updateRival(now);saveTimer+=dt;if(saveTimer>10){save();saveTimer=0;}}}
setInterval(backgroundTick,1000);
document.addEventListener('visibilitychange',()=>{backgroundTick();last=performance.now();backgroundLast=last;});
const nearbyGreetings=new Map();
const worldClock=createWorldClock(),lightClock=createLightClock(),sharedIceClock=createIceClock();
const watchHour=()=>state.worldHour??state.hour;
let leaderboardSort='earned';
$('leaderboard-sort').onclick=()=>{
 leaderboardSort=leaderboardSort==='earned'?'landed':'earned';
 $('leaderboard-sort').textContent=translateText(leaderboardSort==='earned'?'EARNINGS':'WEIGHT');
};
const ownStanding=()=>({name:state.playerName,...companyStanding(state)});
const crewChatter=createCrewChatter(),crewBubble=$('crew-bubble'),crewBubbleText=crewBubble.querySelector('p');
function updateCrewBubble(w,wallDt){
 const active=started&&!document.hidden&&!state.paused&&!waypointTravel&&!document.querySelector('dialog[open]');
 const stats=active?vesselStats(state):null;
 const peers=active&&multiplayer.status==='online'?multiplayer.peers:[];
 const speech=crewChatter({state,weather:w,active,dt:Math.min(wallDt,1),tank:stats?.tank,electric:stats?.powertrain==='electric',peers,selfStanding:peers.length?ownStanding():null,isInHarbor:nearPort});
 if(!speech){crewBubble.hidden=true;return;}
 const p=scene3D?scene3D.project(state.x,state.y,5.8):pos(state.x,state.y);
 const y=p.y-(scene3D?18:42);
 if(p.visible===false||p.x<24||p.x>width-24||y<190||y>height-100){crewBubble.hidden=true;return;}
 const half=Math.min(width*(width<=760?.32:.35),width<=760?104:113);
 const x=clamp(p.x,half+8,width-half-8);
 crewBubble.style.setProperty('--crew-x',Math.round(x)+'px');
 crewBubble.style.setProperty('--crew-y',Math.round(y)+'px');
 crewBubble.style.setProperty('--crew-tail',Math.round(half+p.x-x)+'px');
 if(crewBubble.hidden)crewBubble.hidden=false;
 if(crewBubbleText.textContent!==speech.text)crewBubbleText.textContent=speech.text;
}
let rivalSeason,rivalRoom,rivalAt,rivalPacket,rivalFrom=0,rivalHour=0,rivalArrived=0,rivalDelay=1000,rivalShared=false;
function updateRival(now){
 if(rivalSeason!==state||rivalRoom!==state.worldId){
  rivalSeason=state;rivalRoom=state.worldId;rivalPacket=null;rivalAt=state.hour;rivalShared=false;
 }
 for(const key of multiplayer.takeRivalThefts())if(applyRivalTheft(state,key))save();
 const shared=multiplayer.rival;
 if(shared){
  if(shared!==rivalPacket){
   rivalDelay=rivalPacket?Math.min(1900,Math.max(650,now-rivalArrived)):0;
   rivalFrom=rivalPacket?rivalHour:shared[0];rivalArrived=now;rivalPacket=shared;rivalShared=true;
  }
  rivalHour=rivalFrom+(shared[0]-rivalFrom)*(rivalDelay?clamp((now-rivalArrived)/rivalDelay,0,1):1);
  state.rivalVessel=rivalPose(rivalHour,shared[1],shared[2]);
  const standing=rivalPose(shared[0]);
  Object.assign(state.rivalVessel,{landed:standing.landed,earned:standing.earned});
 }else if(!rivalShared)state.rivalVessel=stepSoloRival(state,state.hour-rivalAt,undefined,multiplayer.status==='offline'&&state.ownWorldId===state.worldId);
 applyRivalRepellentStanding(state,state.rivalVessel,shared?.[0]??state.rivalVessel?.at);
 rivalAt=state.hour;
 const rows=[ownStanding(),...multiplayer.peers,state.rivalVessel].filter(p=>p?.name);
 const board=rows.sort((a,b)=>(b[leaderboardSort]||0)-(a[leaderboardSort]||0))
  .map(p=>`${p.name} · ${Math.round(p.landed)} kg · ${translateText(money(p.earned))}`).join('\n');
 if($('leaderboard-list').textContent!==board)$('leaderboard-list').textContent=board;
}
function frame(now){if(started&&state.playerName){ensureWorldIdentity();multiplayer.tick(state,now);state.multiplayerOnline=multiplayer.status==='online';state.multiplayerHasPeers=multiplayer.peers.length>0;state.worldHour=worldClock.update(state.worldId,multiplayer.clockHost,now,state.multiplayerOnline);if(marketState!==state||marketRoom!==state.worldId){marketState=state;marketRoom=state.worldId;state.crabMarketHour=undefined;marketVideo.reset();}
 if(Number.isFinite(multiplayer.marketHour))state.crabMarketHour=multiplayer.marketHour;
 state.iceWorldHour=sharedIceClock(state.worldId,multiplayer.marketHour,state.worldId!==state.ownWorldId);
 marketVideo.update(state.crabMarketHour===undefined?'local':'shared',marketCycle(crabMarketClockHour(state)));
 syncFishingPressureMarket(state);
 marketVideo.syncVolume();const remoteVessels=multiplayer.peers.flatMap(p=>[p,...(p.fleet||[]).map(b=>({...b,id:p.id+'-fleet-'+b.id}))]);state.remotePlayers=peerSmoother.update(remoteVessels,now).map(p=>({...p,id:'remote-'+p.id,parts:{},engine:0,hold:0,gear:0,color:'#d496ee'}));const close=state.remotePlayers.find(p=>!p.id.includes('-fleet-')&&Math.hypot(p.x-state.x,p.y-state.y)<160);
if(!state.paused&&close&&!nearbyGreetings.has(close.id)){nearbyGreetings.set(close.id,now);if(soundOn)audio?.greet();}
for(const id of nearbyGreetings.keys())if(!state.remotePlayers.some(p=>p.id===id&&Math.hypot(p.x-state.x,p.y-state.y)<190))nearbyGreetings.delete(id);
state.hoseTarget=close&&!state.paused&&!state.deckJob&&!state.incident&&now-(nearbyGreetings.get(close.id)??-Infinity)<3200?close:null;$('world-id').textContent=state.worldId;$('world-status').textContent=multiplayer.status;}if(waypointTravel&&voyageTravelBlocked(state))waypointTravel=null;if(waypointTravel){const before=waypointTravel.elapsed,result=advanceWaypointTravel(state,waypointTravel);clock+=result.elapsed-before;if(result.done){waypointTravel=null;state.message=result.reason==='arrived'?'Next waypoint reached.':result.reason==='fuel'?'Not enough fuel to skip to the waypoint.':result.reason==='ice'?'Drift ice along the shortcut. Navigate around it.':'Cannot skip: check the vessel or route.';save();updateUI();}}const opgDt=Math.max(0,(now-backgroundLast)/1000);backgroundLast=now;weatherPoll+=1;if(weatherPoll===1||weatherPoll%60===0)void liveWeather.update(state);const wallDt=Math.max(0,(now-last)/1000),dt=Math.min(wallDt,.1);last=now;let elapsed=0;fps+=(1/Math.max(wallDt,.001)-fps)*.03;
 if(started&&!state.paused&&canStepVoyage()){if(!waypointTravel&&!opgMovementBlocked(state)){if(!state.tow&&(keys.has('KeyW')||keys.has('ArrowUp')))state.desiredKnots=clamp((state.desiredKnots||0)+dt*2,-3,Math.ceil(vesselStats(state).top*1.94384));if(keys.has('KeyS')||keys.has('ArrowDown'))state.desiredKnots=clamp((state.desiredKnots||0)-dt*2.5,-3,Math.ceil(vesselStats(state).top*1.94384));const helm=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);if(helm)setRudder(state,state.rudder*35+helm*dt*12);}elapsed=advanceVoyage(state,wake,dt,timeSpeed,opgDt);}
 if(started&&!state.playerName){if(marketState!==state){marketState=state;marketVideo.reset();}marketVideo.update('local',marketCycle(state.hour));marketVideo.syncVolume();}
 if(started)updateRival(now);
 clock+=started?elapsed:dt;
 view.x+=(state.x-view.x)*(1-Math.exp(-dt*2));view.y+=(state.y-view.y)*(1-Math.exp(-dt*2));
 view.scale=width<760?1.2:1.65;const currentWeather=conditions(state);visualWeather=transitionWeather(visualWeather,currentWeather,dt,clock,state.x,state.y);const w=renderSeaWeather(visualWeather);
 if(wildlifeSeason!==state){wildlifeSeason=state;wildlifeWatch=createMarineLife();}
 const marineLife=started?wildlifeWatch(state,visualWeather,clock):null;
 state.lightHour=lightClock(watchHour(),now);
 const opgBanner=$('opg-radio'),opgText=state.opgSignal?.text||'';
 if(opgBanner.hidden===!!opgText)opgBanner.hidden=!opgText;
 if(opgText&&opgBanner.lastElementChild.textContent!==opgText)opgBanner.lastElementChild.textContent=opgText;
 const opgContact=visibleOpg(state);
 const renderKey=[scene3D?.revision||0,clock,state.iceWorldHour,Math.floor(watchHour()*60),state.lightHour,width,height,cameraZoom,cameraOverhead,state.paused,state.rivalVessel?.x,state.rivalVessel?.y,state.rivalVessel?.heading,opgContact?.x,opgContact?.y,opgContact?.heading,state.x,state.y,state.heading,state.deck,state.career.boat,state.ice||0,hullCondition(state),state.lights,state.career.parts.lights||0,...[w.waves,w.fog,w.rain,w.snow,w.daylight||0,w.windDirection||0,w.waveDirection||0].map(n=>n.toFixed(2))].join('/');
 const showDeck=started&&cameraOpen&&!!scene3D&&!scene3D.deckMonitorUnavailable&&!document.hidden&&!$('intro').open;
 if(scene3D?.presentDeckMonitor()){
  if(showDeck)drawPrecipitation(cameraImage.getContext('2d'),{...w,windDirection:(w.windDirection??250)-state.heading*180/Math.PI},clock,cameraImage.width,cameraImage.height,quality);
  if(!cameraReady){cameraReady=true;updateDeckMonitor();}
 }
 const captureDeck=showDeck&&(!state.paused||lastDeckRenderKey!==renderKey)&&cameraDue(now);
 if(!state.paused||renderKey!==lastRenderKey||captureDeck){lastRenderKey=renderKey;ctx.clearRect(0,0,width,height);if(scene3D){if(scene3D.draw(state,w,clock,width,height,dpr,wake,marineLife,captureDeck?cameraImage:null,cameraView))lastDeckRenderKey=renderKey;for(const p of [...(state.remotePlayers||[]),...(state.rivalVessel?[state.rivalVessel]:[]),...(opgContact?[opgContact]:[])]){const range=distance(state,p),label=p.rival?rivalReveal(range,w).label:1;if(range>=900||!label)continue;const q=scene3D.project(p.x,p.y,p.rival?19:p===opgContact?9:12);if(q.visible){ctx.globalAlpha=label;ctx.fillStyle="#f3dba9";ctx.font="12px monospace";ctx.fillText(p.name,q.x,q.y);ctx.globalAlpha=1;}}drawBuoyLabels();drawSeaFindLight(clock,w);drawLightGlows();}else{if(gpu)renderer.draw(state,w,clock,view);else drawFallback(ctx,w,clock,view,width,height);drawWakeFallback();drawIceMap(ctx,pos,view.scale);if(state.dieselSlick){const slick=state.dieselSlick,p=pos(slick.x,slick.y);ctx.fillStyle="rgba(5,7,8,"+Math.min(.7,slick.remaining/20)+")";ctx.beginPath();ctx.ellipse(p.x,p.y,24*view.scale,15*view.scale,0,0,Math.PI*2);ctx.fill();}drawGrounds();drawHarbor();drawPots(clock);drawSeaFindLight(clock,w);drawFleetFallback(w);drawBoat(w,clock);drawTowedNetFallback();drawWildlifeFallback(marineLife);}atmosphere(w,clock);
 if(scene3D)drawReplacementOverlay(scene3D.replacementPosition,clock);
 else if(state.overboard?.phase==='flight')drawReplacementOverlay(replacementPose(state.overboard,state,{x:state.x-Math.cos(state.heading)*4,y:state.y-Math.sin(state.heading)*4,height:2}),clock,true);}
 updateCrewBubble(currentWeather,wallDt);
 if(audio){const inFilm=$('intro').open;audio.update(state,visualWeather,soundOn&&!inFilm,scene3D?.bowImpact);
 const ping=activeVoyage(state)?.audio;
 if(ping&&Number.isFinite(ping.interval)&&now>=nextVoyagePing&&!inFilm&&!state.paused&&!document.hidden&&soundOn){
  audio.voyagePing(ping.volume);nextVoyagePing=now+Math.max(260,Math.min(6000,ping.interval));
 }else if(!ping)nextVoyagePing=0;audio.updateMusic(currentWeather,musicOn&&started&&!state.paused&&!inFilm&&!document.hidden);}
 if(!sandbox)automaticUpdate.tick(now);
 uiTimer+=dt;toastAge+=dt;saveTimer+=dt;if(uiTimer>.2){updateUI();uiTimer=0;$('renderer').title=`${sceneError||renderer.label} · ${Math.round(fps)} FPS`;}if(saveTimer>10&&started&&!document.hidden){save();saveTimer=0;}requestAnimationFrame(frame);
}
if(autoResume&&saved)continueSeason(autoResume.paused);else updateUI();requestAnimationFrame(frame);

function groundForecast(g){return ['crab','salmon'].map(species=>{const report=groundReport(g,species,skillRank(state.career,species)||0,watchHour(),species==='crab'?groundFishingPressure(state,g):1);return report?`${species==='crab'?'C':'S'} EST. ${report.low}–${report.high}%`:'';}).filter(Boolean).join(' · ');}

function updateSonar(){const scan=scanSonar(state),panel=$('sonar-panel');panel.hidden=!scan;if(!scan)return;
 const key=[scan.grade,scan.tick,state.x.toFixed(1),state.y.toFixed(1),state.heading.toFixed(2)].join('/');if(key===sonarFrame)return;sonarFrame=key;drawSonar($('sonar-screen'),scan);$('sonar-grade').textContent=`${scan.grade}/5 · ${scan.name}`;$('sonar-depth').textContent=`DEPTH ${scan.depth} M · RANGE ±${scan.radius} M`;$('sonar-readings').textContent=`CRAB ${scan.crab.low}–${scan.crab.high}% · FISH ${scan.salmon.low}–${scan.salmon.high}%`;$('sonar-screen').setAttribute('aria-label',`Bottom sonar: ${scan.depth} meters deep. Crab signal ${scan.crab.low} to ${scan.crab.high} percent. Fish signal ${scan.salmon.low} to ${scan.salmon.high} percent.`);}

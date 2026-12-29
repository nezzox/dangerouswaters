import {hullCondition,hullListPose} from './hull-casualty.mjs?v=0.18.137';
import {seaIceNear} from './sea-ice.mjs?v=0.18.137';
import {iceHour} from './sea-ice-contact.mjs?v=0.18.138';
import {buildSeaIce} from './sea-ice-mesh.mjs?v=0.18.140';
import {cameraOperatorPose} from './documentary-camera.mjs?v=0.18.138';
import {auctionHull,HIGHWATER_WORK_LIGHTS} from './floating-auction-art.mjs?v=0.18.136';
import {diverStaging} from './harbor-voyage-visuals.mjs?v=0.18.135';
import {BOATS} from './catalog.mjs?v=0.18.132';
import {buoyStyle} from './equipment.mjs?v=0.18.138';
import {buoyMesh,buoyLampOn} from './buoy-style-mesh.mjs?v=0.18.140';
import {dutchHarborSeason} from './harbor-calendar.mjs';
import {buildDutchHarborSeason} from './harbor-season-mesh.mjs?v=0.18.140';
import {createCruiseScene} from './cruise-scene.mjs?v=0.18.132';
import {geoToWorld,ST_PAUL_QUAY,OLD_HARBOR_QUAY} from './world.mjs?v=0.18.132';
import {ST_PAUL_EAST_SCALE} from './st-paul-grade.mjs';
import {visibleOpg} from './opg-encounter.mjs?v=0.18.132';
import {longwakeBuoys} from './longwake.mjs?v=0.18.132';
import {cargoHatchLocal,cargoHatchPosition,cargoUnloadHatch} from './cargo-hatch.mjs?v=0.18.132';
import {seaFogStrength,rivalReveal,buoyReveal} from './maritime-fog.mjs?v=0.18.132';
import {spottedSeaBuoy,seaFindFlashes} from './sea-finds.mjs?v=0.18.138';
import {createDeckCapture,deckMonitorCamera,DECK_MONITOR_WIDTH,DECK_MONITOR_HEIGHT} from './deck-monitor.mjs?v=0.18.132';
import {buildMarineLife} from './marine-life-mesh.mjs?v=0.18.140';
import {isTowedNet,salmonTowPoint} from './salmon-market.mjs?v=0.18.132';
import {daylightAt} from './world.mjs?v=0.18.132';
import {atmosphereAt} from './atmosphere.mjs?v=0.18.132';
import {replacementPose,replacementCamera,REPLACEMENT_HOVER} from './man-overboard.mjs?v=0.18.132';
import {createAntialias} from './antialias.mjs?v=0.18.132';
import {createCinematicPost} from './cinematic-post.mjs?v=0.18.140';
import {createMarineMaterials} from './cinematic-materials.mjs?v=0.18.140';
import {createPlanarTarget,planarMirror,planarDirection} from './cinematic-planar.mjs?v=0.18.140';
import {LIGHTING_PROFILES} from './light-upgrades.mjs?v=0.18.132';
import {deckFrame,deckSign,fishingHullProfile,isLongwake,LONGWAKE_GEAR,isSkybridge,isNightglass,NIGHTGLASS_LIFT,SKYBRIDGE_FEED,SKYBRIDGE_BAY,vesselExterior,workX,isSplitBow} from './vessel-profile.mjs?v=0.18.132';
import {deckDamageMix,exhaustCue,exhaustOutlets,haulEffects,workLights} from './deck-effects.mjs?v=0.18.132';
import {createTerrainLoader} from './terrain-loader.mjs?v=0.18.140';
import {launcherAft,craneColor,craneControlLocal,cranePivotLocal,hasDualCranes,hasRotaryCrane,isDeepwell,workingCraneSide,isIronline,ironlineTrolleyPose} from './crane-style.mjs?v=0.18.138';
import {rackScale} from './vessel-style.mjs?v=0.18.138';
import {potLauncherActive,potLauncherSide} from './pot-launcher.mjs?v=0.18.138';
import {potLauncherHingeLocal,potLauncherVisualPose} from './pot-launcher-visual.mjs?v=0.18.138';
import {potLauncherMesh,POT_LAUNCHER_PARTS} from './pot-launcher-blender-data.mjs?v=0.18.136';
import {createRackInstances} from './rack-instances.mjs?v=0.18.138';
import {lineHaulerMounts,haulerAtWork,haulerMotion} from './line-hauler.mjs?v=0.18.138';
import {netWorkPose,towedNetPose} from './deck-work.mjs?v=0.18.138';
import {visibleFleet,fleetColor} from './fleet-visuals.mjs?v=0.18.132';
import {fleetStats} from './fleet.mjs?v=0.18.140';
import {buildPortScenery,buildPortBoom,buildPortCraneHead,buildPortCraneHook,PORT_CRANE_SHEAVE_HEIGHT,PORT_CRANE_AUX_SHEAVE,dutchApronLamps,dutchDockhandPose} from './port-scenery.mjs?v=0.18.140';
import {buildGeography} from './geography-mesh.mjs?v=0.18.140';
import {createBowImpact,createDeckWater,hullWaterKind,stepBowImpact,stepDeckWater} from './deck-water.mjs?v=0.18.132';
import {dockingStage,QUAY,BERTH,PORT_QUAYS,berthsAt,quayPoint,canonicalBerth} from './harbor.mjs?v=0.18.132';
import {vesselStats} from './career.mjs?v=0.18.138';
import {boatById} from './catalog.mjs?v=0.18.132';
import {createBuoyancy,hullWaveTarget,stepBuoyancy} from './buoyancy.mjs?v=0.18.132';
import {buildFoam} from './foam.mjs?v=0.18.132';
import {fenderPose,createFenderMotion,stepFenderMotion,ropePoints,hullWidthAt} from './fenders.mjs?v=0.18.132';
import {inverseTransform,multiply,transform,perspective,lookAt,identity,project} from './math3d.mjs?v=0.18.132';
import {geometry,buildOpgWatchkeeper,buildBlenderSiteMesh,buildRackPot,buildDeckWash,buildVisualVessel as buildVessel,buildBuoy,buildOceanGrid,buildCrewParts,buildDeckEquipment,buildArticulatedCrane} from './geometry.mjs?v=0.18.140';
import {deckCraneRig} from './deck-crane-rig.mjs?v=0.18.136';
import {buildDualCraneArt} from './dual-deck-crane-art.mjs?v=0.18.136';
import {dualCranePose} from './dual-crane-visual.mjs?v=0.18.138';
import {craneParkPose,deckWorkPose,returningCranePose,skybridgeTransfer,nightglassLiftY,longwakeFeedPose} from './deck-work.mjs?v=0.18.138';
import {createCrew,commandCrew,stepCrew,crewPose} from './crew.mjs?v=0.18.138';
import {haulingStance} from './crew-haul-stance.mjs';
import * as shaders from './scene-shaders.mjs?v=0.18.140';
import {surfaceWinter} from './cold-visuals.mjs';
import {buildVesselWinterMesh,winterDepositLevels} from './vessel-winter-mesh.mjs?v=0.18.140';
export {seaHeight as surfaceHeight} from './sea-spectrum.mjs?v=0.18.132';
import {seaHeight,seaSettings,directionalSpectrum} from './sea-spectrum.mjs?v=0.18.132';
const worldVector=(m,[x,y,z])=>[m[0]*x+m[4]*y+m[8]*z,m[1]*x+m[5]*y+m[9]*z,m[2]*x+m[6]*y+m[10]*z];
const worldPoint=(m,point)=>worldVector(m,point).map((v,i)=>v+m[12+i]);
function ortho(l,r,b,t,n,f){return new Float64Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1]);}
const MAX_CAMERA_ZOOM=8;
export function zoomCamera(zoom,factor){return Math.max(.38,Math.min(MAX_CAMERA_ZOOM,zoom*factor));}
export function createScene(canvas,{preview=false,reviewCamera=null,harborDate=()=>new Date(),quality=2}={}){
 let stringFeed=null,cabinCapture=null,currentSea={},haulerAngles=[0,0],winchMotion=haulerMotion(),deckCamSide=0;const surfaceHeight=(x,z,t,waves)=>seaHeight(x,z,t,waves,currentSea);
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});if(!gl)return null;
 quality=Math.max(0,Math.min(2,Number(quality)||0));
 const matrixScratch=new Float32Array(16),clipScratch=new Float64Array(16),inverseScratch=new Float64Array(16);let lampProfile=LIGHTING_PROFILES[0];
 function matrix(location,value){matrixScratch.set(value);gl.uniformMatrix4fv(location,false,matrixScratch);}
 function modelMatrices(p,model){matrix(p.u.uModel,model);if(p.view)matrix(p.u.uMVP,multiply(p.view,model,clipScratch));if(p.light&&p.u.uShadowMVP)matrix(p.u.uShadowMVP,multiply(p.light,model,clipScratch));if(p.eye)gl.uniform3f(p.u.uRelativeEye,p.eye[0]-model[12],p.eye[1]-model[13],p.eye[2]-model[14]);}
 const resources=[],programs=[];let running=true;
 function program(vs,fs){const p=gl.createProgram();for(const [kind,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const shader=gl.createShader(kind);gl.shaderSource(shader,code);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error(message);}gl.attachShader(p,shader);gl.deleteShader(shader);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));programs.push(p);const names=['uVP','uLightVP','uModel','uMVP','uShadowMVP','uRelativeEye','uLampUpgrade','uHullOrigin','uHullOffset','uTime','uDetailTime','uWeather','uSea','uWavePhase[0]','uSwellWeight[0]','uBoat','uEye','uShadow','uCenter','uRemoteLights[0]','uQuayLights[0]','uDieselSlick','uPixelRatio','uDaylight','uLights','uHullY','uWake[0]','uWakeInfo[0]','uWakeCount','uWakeTime','uHullRamp','uDeckSign','uLocalLights[0]','uWorkRoll','uCraneColor','uKind','uInstanced','uRackScale','uReflectionPass','uGraphicQuality','uReflectionPlane','uDeckReflectionReady','uDeckReflection','uDeckReflectionVP','uMarineAlbedo','uMarineORM','uPlanarHeight','uQuayReflection','uQuayReflectionVP','uQuayReflectionReady','uReflection','uReflectionVP','uHullInverse','uDeckWater','uBowWash','uVesselIce','uHullCasualty','uSurfaceWinter','uSeaFog','uContact','uAtmosphere','uSkyForward','uSkyRight','uSkyUp'];return {p,u:Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(p,n)]))};}
 function mesh(data,stride=11,kind=0){const vao=gl.createVertexArray(),buffer=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);const sizes=stride===11?[3,3,3,2]:[3];let offset=0;for(let i=0;i<sizes.length;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,sizes[i],gl.FLOAT,false,stride*4,offset*4);offset+=sizes[i];}const m={vao,buffer,count:data.length/stride,kind};resources.push(m);return m;}
 function destroyMesh(m){gl.deleteVertexArray(m.vao);gl.deleteBuffer(m.buffer);if(m.instances)gl.deleteBuffer(m.instances);resources.splice(resources.indexOf(m),1);}
 let winterSource=null,winterMeshes=null,winterVisible={snow:0,ice:0};
 let ocean,solid,depth,spray,foam,sky,vessel,harbor,buoy,seaFindBuoy,buoyBeacon,seaFindBeacon,water,shadowTexture,shadowFrame;
 try{ocean=program(shaders.oceanVertex,shaders.oceanFragment);solid=program(shaders.meshVertex,shaders.meshFragment);depth=program(shaders.depthVertex,shaders.depthFragment);spray=program(shaders.sprayVertex,shaders.sprayFragment);foam=program(shaders.meshVertex,shaders.foamFragment);sky=program(shaders.skyVertex,shaders.skyFragment);vessel=mesh(buildVessel(0),11,1);harbor=mesh(buildPortScenery(),11,2);buoy=mesh(buildBuoy());seaFindBuoy=mesh(buildBuoy([.18,.72,.75]));
  const beaconGeometry=geometry();beaconGeometry.tube([0,2.214,0],[0,2.282,0],.10,[.98,.56,.14],9,.26,2.1);buoyBeacon=mesh(beaconGeometry.array(),11,6);
  const findBeacon=geometry();findBeacon.tube([0,2.214,0],[0,2.282,0],.10,[.35,.96,1],9,.26,2.5);seaFindBeacon=mesh(findBeacon.array(),11,6);water=mesh(buildOceanGrid(5600),3);
  shadowTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shadowTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,2048,2048,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  shadowFrame=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFrame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadowTexture,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Unable to create shadow framebuffer');gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 }catch(error){for(const m of resources){gl.deleteBuffer(m.buffer);gl.deleteVertexArray(m.vao);}for(const p of programs)gl.deleteProgram(p);throw error;}
 const reflectionTexture=gl.createTexture(),reflectionDepth=gl.createRenderbuffer(),reflectionFrame=gl.createFramebuffer();let reflectionWidth=0,reflectionHeight=0;
 const antialias=createAntialias(gl,program);
 const cinema=createCinematicPost(gl,program),marineMaterials=createMarineMaterials(gl);
 const quayTexture=gl.createTexture(),quayDepth=gl.createRenderbuffer(),quayFrame=gl.createFramebuffer(),emptyReflection=gl.createTexture();
 gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,emptyReflection);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.activeTexture(gl.TEXTURE0);
 let quayWidth=0,quayHeight=0,quayReady=false,quayVP=identity();
 function resizeQuay(w,h){
  const sourceWidth=w;w=Math.min(768,Math.max(1,Math.floor(w*.5)));h=Math.max(1,Math.floor(w*h/sourceWidth));
  if(w===quayWidth&&h===quayHeight)return quayAllocated;
  quayWidth=w;quayHeight=h;gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,quayTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
  gl.bindRenderbuffer(gl.RENDERBUFFER,quayDepth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
  gl.bindFramebuffer(gl.FRAMEBUFFER,quayFrame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,quayTexture,0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,quayDepth);
  const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);return ok;
 }
 let quayAllocated=false;
 const deckMirror=createPlanarTarget(gl,512,8);let deckReflectionReady=false,deckReflectionVP=identity();

 function resizeReflection(width,height){const w=Math.min(1536,width),h=Math.max(1,Math.round(w*height/width));if(w===reflectionWidth&&h===reflectionHeight)return;reflectionWidth=w;reflectionHeight=h;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,reflectionTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.bindRenderbuffer(gl.RENDERBUFFER,reflectionDepth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,reflectionFrame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,reflectionTexture,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,reflectionDepth);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Unable to create water reflection framebuffer');gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);}
 let crew=createCrew(),lastCrewState=null,buoyancy=null,fenderMotion=createFenderMotion();const crewMeshes=[0,1,2].map(role=>Object.fromEntries(Object.entries(buildCrewParts(role)).map(([key,data])=>[key,mesh(data,11,3)])));const foamMesh=mesh(new Float32Array(0));let foamKey='';
 const washProgram=program(shaders.deckWashVertex,shaders.deckWashFragment),deckWater=createDeckWater(),bowSensor=createBowImpact();let bowSplash=0,bowWash=0,bowImpactSerial=0,bowImpactLevel=0,lastBowX=0,lastBowZ=0,lastBowHull='';let washMesh=mesh(buildDeckWash(undefined,true));let currentInverse=identity(),currentHull=identity();
 const equipment=Object.fromEntries(Object.entries(buildDeckEquipment()).map(([key,data])=>[key,mesh(data,11,key==='boom'?5:0)]));const crane=Object.fromEntries(Object.entries(buildArticulatedCrane()).map(([key,data])=>[key,mesh(data,11,5)]));const portBoom=mesh(buildPortBoom(),11,2),portCraneHead=mesh(buildPortCraneHead(),11,2),portCraneHook=mesh(buildPortCraneHook(),11,2);const localLights=new Float32Array(40);let lampSpecs=workLights(),stacks=exhaustOutlets(),damage=deckDamageMix({}),craneFault=false,drainDebt=0,smokeDebt=0,currentEye=[0,0,0];
 const gantryCar=geometry(),rollerPaint=[.19,.24,.25],gantryPaint=[.64,.52,.24];
 gantryCar.roundedBox(0,0,0,.61,.41,.58,.055,rollerPaint,.67);
 for(const z of [-.20,.20]){
  gantryCar.box(0,.19,z,.59,.13,.115,gantryPaint,.51);
  gantryCar.tube([-.34,-.03,z],[.34,-.03,z],.085,[.23,.27,.25],8,.7);
 }
 gantryCar.box(0,-.17,0,.31,.14,.42,gantryPaint,.73);
 const gantryTrolley=mesh(gantryCar.array());
 let dualCraneVisual=null,dualCraneMeshes=null,lastDualSetSide=1;
 let deckVisual=null,launcherVisual=null,playerCasualty=0,currentBoat=identity(),daylight=1,atmosphere=atmosphereAt(12),lightEnabled=true,crewPitch=0,crewRoll=0,currentWaves=0,wakeCount=0,wakeTime=0;const wakePositions=new Float32Array(48*4),wakeInfo=new Float32Array(48*4);
 const particles=[],particleData=new Float32Array(1200*6),particleVAO=gl.createVertexArray(),particleBuffer=gl.createBuffer();gl.bindVertexArray(particleVAO);gl.bindBuffer(gl.ARRAY_BUFFER,particleBuffer);gl.bufferData(gl.ARRAY_BUFFER,particleData.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
 let revision=0,terrain=null,terrainKey='',terrainModel=identity();const terrainLoader=preview?null:createTerrainLoader();
 let vesselKey='',currentDesign=boatById(),lastTime=0,spawnDebt=0,seed=7629,zoom=.74,cameraTilt=1,cameraFar=1500,viewProjection=identity(),size={width:1,height:1},lastHullY=0;
 const dutchLights=new Float32Array(dutchApronLamps().flat()),noQuayLights=new Float32Array(24);
 const auctionLights=new Float32Array(24);let lightAuction=false;
 const lineShape=geometry();
 lineShape.tube([0,0,0],[0,1,0],.052,[.51,.44,.28],8,.86);
 const mooringLine=mesh(lineShape.array());
 const cleatShape=geometry();
 cleatShape.box(0,.01,0,.26,.06,.12,[.10,.14,.15]);
 cleatShape.tube([0,.02,0],[0,.12,0],.045,[.21,.26,.26],6);
 cleatShape.tube([-.16,.12,0],[.16,.12,0],.042,[.21,.26,.26],6);
 const mooringCleat=mesh(cleatShape.array());
 let dockhand=null;
 const malletShape=geometry();
 malletShape.tube([0,0,0],[0,-.52,0],.026,[.48,.32,.16],6);
 malletShape.roundedBox(0,-.51,0,.23,.10,.095,.018,[.24,.27,.29],.42);
 const mallet=mesh(malletShape.array());
 const marineMeshes=preview?null:Object.fromEntries(Object.entries(buildMarineLife()).map(([key,data])=>[key,mesh(data)]));
 function drawWildlife(p,life,w,t){
  if(!marineMeshes||!life)return;
  const surface=a=>surfaceHeight(a.x,a.y,t,w.waves);
  if(life.kind==='otter'){
   for(const a of life.animals)drawMesh(p,marineMeshes.otter,transform(a.x,surface(a)+a.rise,a.y,a.heading,a.pitch,a.roll));
   return;
  }
  const model=transform(life.x,surface(life)+life.rise,life.y,life.heading,life.pitch);
  drawMesh(p,marineMeshes.whale,model);
  drawMesh(p,marineMeshes.flukes,multiply(model,transform(-6.25,-.64,0,0,-.55*life.fluke)));
 }
 const aircraft=geometry(),blades=geometry();
 aircraft.ellipsoid(0,0,0,3.1,1.15,1.12,[.73,.21,.08]);
 aircraft.ellipsoid(1.4,.24,0,1.35,.8,1.08,[.11,.19,.23]);
 aircraft.tube([-1.7,.18,0],[-6,.55,0],.28,[.72,.24,.10],10);
 aircraft.box(-5.7,1.05,0,.7,1.5,.15,[.73,.21,.08]);
 for(const side of [-1,1]){
  aircraft.tube([-1.8,-1.45,side], [2,-1.45,side],.085,[.13,.16,.17],8);
  aircraft.tube([0,-.72,side*.6], [0,-1.45,side],.085,[.13,.16,.17],8);
 }
 blades.box(0,1.4,0,9,.055,.22,[.13,.15,.16]);
 blades.box(0,1.4,0,.22,.055,9,[.13,.15,.16]);
 aircraft.roundedBox(-.45,.97,0,2.15,.65,1.35,.24,[.48,.23,.12],.65);
 aircraft.tube([-.1,1.15,0],[-.1,1.54,0],.12,[.18,.22,.23],10);
 aircraft.box(-4.75,.65,0,1.05,.12,2.25,[.69,.27,.12],.6);
 aircraft.box(-5.74,.96,.19,1.85,.14,.14,[.17,.21,.24],.67);
 aircraft.box(-5.74,.96,.19,.14,1.85,.14,[.17,.21,.24],.67);
 for(const side of [-1,1]){
  aircraft.roundedBox(.05,.32,1.04*side,1.44,.55,.09,.04,[.10,.18,.22],.24);
  aircraft.box(-.94,-.06,1.05*side,.42,.55,.08,[.77,.48,.24],.64);
  aircraft.box(-.18,-.63,1.02*side,2.45,.15,.10,[.72,.67,.48],.62);
 }
 aircraft.ellipsoid(1.95,-.68,0,.22,.15,.24,[.9,.92,.75],.25);
 const helicopter=mesh(aircraft.array()),rotors=mesh(blades.array());
 const tugShape=geometry();
 const sections=[[-6.6,1.6],[-5.5,2.25],[-2,2.52],[2.8,2.48],[5,1.85],[6.55,.25]];
 const hull=[.13,.20,.23],trim=[.71,.36,.14],cabin=[.64,.64,.56],rubber=[.075,.085,.084],window=[.10,.19,.22];
 for(let i=1;i<sections.length;i++){
  const [x,a]=sections[i-1],[end,b]=sections[i];
  tugShape.quad([x,1.25,-a],[x,1.25,a],[end,1.25,b],[end,1.25,-b],[.27,.30,.27],.86);
  for(const side of [-1,1]){
   const q=(y,z,w)=>[y[0],z,y[1]*side*w];
   const first=[x,a],last=[end,b];
   const face=(low,high,scale,color)=>{
    const verts=[q(first,low,scale),q(last,low,scale),q(last,high,1),q(first,high,1)];
    tugShape.quad(...(side>0?verts:verts.reverse()),color,.7);
   };
   face(-1.25,.68,.72,hull);face(.68,1.25,1,trim);
   tugShape.tube([x,.87,a*side],[end,.87,b*side],.14,rubber,8);
   tugShape.tube([x,1.94,a*side*.95],[end,1.94,b*side*.95],.039,[.63,.65,.61],6);
   tugShape.tube([x,1.26,a*side*.95],[x,1.94,a*side*.95],.043,[.63,.65,.61],6);
  }
 }
 tugShape.quad([-6.6,-1.25,-1.15],[-6.6,-1.25,1.15],[-6.6,1.25,1.6],[-6.6,1.25,-1.6],hull,.73);
 tugShape.roundedBox(.85,2.24,0,4.5,2.06,3.16,.22,cabin,.7);
 tugShape.roundedBox(1.38,3.61,0,3.68,1.2,3.52,.26,cabin,.65);
 tugShape.roundedBox(1.39,4.29,0,4.15,.31,3.91,.14,trim,.67);
 for(const side of [-1,1]){
  for(const x of [.16,1.37,2.59])tugShape.box(x,3.71,1.768*side,.91,.53,.055,window,.27);
  tugShape.box(-.45,2.23,1.58*side,.64,1.7,.05,[.24,.30,.30],.66);
  for(const x of [-4.7,-2.5,.3,3.59]){
   const z=side*(x>3?2.20:2.48);
   tugShape.tube([x,.66,z],[x,.66,z+side*.15],.38,rubber,14,.91);
   tugShape.tube([x,1.33,z*.93],[x,.9,z],.032,[.42,.39,.29],6);
  }
 }
 for(const z of [-1.08,0,1.08])tugShape.box(3.22,3.7,z,.055,.52,.78,window,.23);
 tugShape.tube([-1.7,2.3,0],[-1.93,5.07,0],.29,[.23,.26,.26],10);
 tugShape.tube([-1.93,4.68,0],[-1.97,5.09,0],.30,trim,10);
 tugShape.tube([1.28,4.43,0],[1.28,6.02,0],.068,[.68,.69,.65],8);
 tugShape.box(1.28,5.68,0,1.08,.11,.20,[.68,.69,.65],.57);
 tugShape.box(-3.7,1.55,0,1.48,.57,1.45,[.27,.31,.30],.7);
 tugShape.tube([-3.7,1.93,-.66],[-3.7,1.93,.66],.26,[.39,.31,.21],12);
 tugShape.box(2.77,4.1,-1.58,.22,.16,.17,[.87,.12,.07],.35,1.3);
 tugShape.box(2.77,4.1,1.58,.22,.16,.17,[.15,.88,.27],.35,1.3);
 tugShape.box(-1.2,3.01,0,.26,.21,.35,[.94,.84,.57],.35,1.4);
 const tugMesh=mesh(tugShape.array(),11,6),towLineShape=geometry();
 towLineShape.tube([0,0,0],[0,1,0],.065,[.94,.11,.064],8,.78,.17);
 const towLineMesh=mesh(towLineShape.array());

 const remoteLights=new Float32Array(32);
 const fleetMeshes=new Map();let nearbyFleet=[],exhaustFleet=[];
 function prepareFleet(s,w,t,dt){const active=new Set();nearbyFleet=visibleFleet(s).map(v=>{const b=v.boat,stats=fleetStats(s,b),operation=b.rival?b.deckJob:b.phase==='deploy'?b.fleetDeployJob:b.phase==='haul'?b.fleetHaulJob:null,deck=Math.max(0,(b.inventoryTracked?b.deck:stats.potCapacity-b.pots.length)-(operation?.kind==='deploy'&&!b.rival?1:0)),launcherStern=launcherAft(stats)&&potLauncherActive(b,stats),key=stats.id+'/'+b.color+'/'+!!stats.dualDeckCrane+'/'+launcherStern;active.add(b.id);let entry=fleetMeshes.get(b.id);if(!entry||entry.key!==key){if(entry){destroyMesh(entry.vessel);destroyMesh(entry.buoy);}entry={key,stacks:exhaustOutlets(stats),smokeDebt:0,vessel:mesh(buildVessel(0,{...stats,launcherStern}),11,1),buoy:mesh(buildBuoy(fleetColor(b.color))),body:entry?.body||createBuoyancy(surfaceHeight(b.x,b.y,t,w.waves))};fleetMeshes.set(b.id,entry);}stepBuoyancy(entry.body,hullWaveTarget(b,stats,(x,z)=>surfaceHeight(x,z,t,w.waves)),s.paused?0:dt,stats);const casualty=hullCondition(b),pose=hullListPose(entry.body,casualty,stats.beam);const model=transform(b.x,pose.height-.25,b.y,b.heading,pose.pitch,pose.roll);for(let k=0;k<3;k++){model[k]*=stats.length/24;model[4+k]*=1+(stats.length-24)*.012;model[8+k]*=stats.beam/7.6;}const range=Math.hypot(b.x-s.x,b.y-s.y),reveal=b.rival?rivalReveal(range,w):null;
 if(v.visible&&(!reveal||reveal.hull>0)&&(b.rival||operation||entry.deckCrew)){
  entry.deckCrew??=createCrew();
  const options={design:stats,deck,operation:operation||null,speed:b.speed,pace:1.55};
  const action=operation?.kind||(b.mode==='landing'?'unload':null),key=b.rival?action&&b.index+'/'+b.stage:operation;
  if(action&&entry.deckJobKey!==key)commandCrew(entry.deckCrew,action,options);
  entry.deckJobKey=key;
  stepCrew(entry.deckCrew,s.paused?0:dt,w.waves,options);
 }
 const drawWork=v.visible&&(!reveal||reveal.hull>0),launcher=drawWork&&potLauncherActive(b,stats)?potLauncherVisualPose(operation,{deck},stats,potLauncherSide(stats)):null;
 return {...v,entry,model,casualty,deckFrame:deckFrame(model,stats),stats,deck,operation,range,reveal,launcher,
  fishingWork:drawWork?(operation?.launcher?launcher?.pot:deckWorkPose(operation,{x:b.x,y:b.y,heading:b.heading,deck},stats)):null};});for(const [id,entry] of fleetMeshes)if(!active.has(id)){destroyMesh(entry.vessel);destroyMesh(entry.buoy);fleetMeshes.delete(id);}}
 function contactMaterial(p,opacity,lamps=-1){
  if(p!==solid)return;
  gl.uniform2f(p.u.uContact,opacity,lamps);
  if(opacity<1){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);}
  else gl.disable(gl.BLEND);
 }
 const equippedBuoys=new Map();
 function drawPotBuoy(p,model,pot,w,t,reveal){
  const style=!pot.seaFind&&buoyStyle(pot.buoyStyle);
  let custom=style&&equippedBuoys.get(style.id);
  if(style&&!custom){
   const parts=buoyMesh(style);
   custom={body:mesh(parts.body),beacon:mesh(parts.beacon,11,6)};equippedBuoys.set(style.id,custom);
  }
  const at=transform(pot.x,surfaceHeight(pot.x,pot.y,t,w.waves),pot.y,0,Math.sin(t+pot.id)*.10,Math.cos(t*.7+pot.id)*.08);
  if(!reveal||reveal.hull>0){
   if(reveal)contactMaterial(p,reveal.hull);
   drawMesh(p,custom?.body||model,at);
   if(reveal)contactMaterial(p,1);
  }
  const pulse=(t+(Number(pot.id)||0)*.71)%3.4;
  if(p===solid&&(pot.seaFind?reveal?.flash>.01&&seaFindFlashes(t):daylight<.52&&(style?buoyLampOn(style,pulse):pulse<.21||(pulse>.38&&pulse<.55))))drawMesh(p,pot.seaFind?seaFindBeacon:custom?.beacon||buoyBeacon,at);
 }
 let opgMesh=null,opgLoad=null,opgBody=null,opgModel=null;
 const opgDimensions={length:18.5,beam:6.1};
 function prepareOpg(s,w,t,dt){
  const b=visibleOpg(s);
  if(!b){opgModel=null;opgBody=null;return;}
  if(!opgLoad)opgLoad=import('./opg-watchkeeper-data.mjs?v=0.18.132').then(data=>{
   if(running)opgMesh=mesh(buildOpgWatchkeeper(data.positions,data.skin));
  }).catch(error=>console.error('OPG model unavailable',error));
  if(!opgBody)opgBody=createBuoyancy(surfaceHeight(b.x,b.y,t,w.waves));
  stepBuoyancy(opgBody,hullWaveTarget(b,opgDimensions,(x,z)=>surfaceHeight(x,z,t,w.waves)),s.paused?0:dt,opgDimensions);
  const distance=Math.hypot(s.x-b.x,s.y-b.y);
  const reveal=rivalReveal(distance,w);
  const edge=Math.max(0,Math.min(1,(1630-distance)/240));
  opgModel={matrix:transform(b.x,opgBody.height-.34,b.y,b.heading,opgBody.pitch,opgBody.roll),
   alpha:reveal.hull*edge};
 }
 function drawOpg(p){
  if(!opgMesh||!opgModel||opgModel.alpha<=.005||(p!==solid&&opgModel.alpha<.24))return;
  contactMaterial(p,opgModel.alpha);
  drawMesh(p,opgMesh,opgModel.matrix);
  contactMaterial(p,1);
 }
 const authoredSites=[{
  position:QUAY,scale:1,localQuay:true,read:()=>import('./dutch-harbor-blender-art.mjs').then(m=>m.dutchHarborArt)
 },{
  position:ST_PAUL_QUAY,scale:ST_PAUL_EAST_SCALE,read:()=>import('./st-paul-blender-art.mjs').then(m=>m.stPaulHarborArt)
 },{
  position:OLD_HARBOR_QUAY,
  scale:Math.cos(53.9034*Math.PI/180)/Math.cos(57.1997175*Math.PI/180),
  read:()=>import('./old-harbor-blender-art.mjs').then(m=>m.oldHarborArt)
 }];
 function drawAuthoredSites(p,s){
  for(const site of authoredSites){
   if(Math.hypot(site.position.x-s.x,site.position.y-s.y)>3600)continue;
   if(!site.pending)site.pending=site.read().then(data=>{
    if(!running)return;
    const anchor=site.localQuay?QUAY:geoToWorld(...data.anchor);
    const heading=site.localQuay?Math.atan2(QUAY.ty,QUAY.tx):0;
    site.model=transform(anchor.x,0,anchor.y,heading);
    site.unit=data.positionScale;
    if(site.localQuay){
     const replacement=mesh(buildPortScenery(QUAY,false,true),11,2);
     destroyMesh(harbor);harbor=replacement;
    }
    site.geoms=data.meshes.map(g=>({g,bounds:g.bounds,mesh:null}));
   }).catch(error=>console.error('Regional harbor art unavailable',error));
   const dx=s.x-site.model?.[12],dz=s.y-site.model?.[14];
   const x=site.localQuay?dx*QUAY.tx+dz*QUAY.ty:dx,z=site.localQuay?-dx*QUAY.ty+dz*QUAY.tx:dz;
   for(const tile of site.geoms||[]){
    const [l,t,r,b]=tile.bounds,d=Math.hypot(Math.max(l*site.scale-x,0,x-r*site.scale),Math.max(t-z,0,z-b));
    if(d>Math.max(1250,zoom*280))continue;
    if(!tile.mesh)tile.mesh=mesh(buildBlenderSiteMesh(tile.g,site.unit,site.scale),11,0);
    drawMesh(p,tile.mesh,site.model);
   }
  }
 }
 let seasonCheck=-Infinity,activeSeason=null;
 const seasonalMeshes=new Map();
 function drawSeason(p,s,t){
  if(preview||Math.hypot(s.x-QUAY.x,s.y-QUAY.y)>820)return;
  if(t-seasonCheck>=10||t<seasonCheck){seasonCheck=t;activeSeason=dutchHarborSeason(harborDate());}
  if(!activeSeason)return;
  if(!seasonalMeshes.has(activeSeason))seasonalMeshes.set(activeSeason,mesh(buildDutchHarborSeason(activeSeason),11,6));
  drawMesh(p,seasonalMeshes.get(activeSeason),identity());
 }
 const cruises=preview?null:createCruiseScene({mesh,decode:buildOpgWatchkeeper,transform,surfaceHeight,contactMaterial,drawMesh,running:()=>running});
 const launcherMountMeshes=new Map(),launcherHinge=potLauncherHingeLocal();
 function drawLauncher(p,boat,pose){
  if(!pose)return;
  if(!launcherMountMeshes.size)for(const key of POT_LAUNCHER_PARTS)
   launcherMountMeshes.set(key,mesh(potLauncherMesh(key),11,key==='ready'||key==='cycle'?6:0));
  const root=multiply(boat,pose.mount.matrix),cradleFrame=transform(...launcherHinge,0,0,pose.tip);
  const tipping=multiply(root,cradleFrame);
  drawMesh(p,launcherMountMeshes.get('base'),root);
  drawMesh(p,launcherMountMeshes.get('cradle'),tipping);
  if(pose.indicator!==0)drawMesh(p,launcherMountMeshes.get(pose.indicator===1?'ready':'cycle'),root);
  for(const s of [-1,1]){
   const a=[s*.53,.21,-.37],b=worldPoint(cradleFrame,[s*.53,.045,-.47]);
   const knee=a.map((v,i)=>v+(b[i]-v)*.64);
   cable(p,root,a,knee,launcherMountMeshes.get('sleeve'));cable(p,root,knee,b,launcherMountMeshes.get('ram'));
  }
 }
 function launcherCage(p,hull,draw,stats){
  if(!draw?.visible)return null;
  const cage=transform(...draw.position,draw.heading,0,draw.roll);
  const scale=rackScale(stats);
  for(const [i,offset] of [0,4,8].entries())for(let j=0;j<3;j++)cage[offset+j]*=scale[i];
  const model=multiply(hull,cage);
  drawMesh(p,equipment.pot,model);
  return model;
 }
 function drawFleet(p,w,t){drawOpg(p);cruises?.draw(p);for(const v of nearbyFleet){if(v.visible&&(!v.reveal||v.reveal.hull>0)){
  if(v.reveal)contactMaterial(p,v.reveal.hull,v.reveal.lamps);
  gl.uniform1f(p.u.uHullCasualty,v.casualty);drawMesh(p,v.entry.vessel,v.model);gl.uniform1f(p.u.uHullCasualty,0);const deck=v.deckFrame;
  drawIronlineTrolley(p,deck,v.stats,v.boat.ironlineStage,v.operation);
  if(v.launcher){drawLauncher(p,deck,v.launcher);if(v.stats.id==='nordvind')launcherCage(p,deck,v.launcher.pot,v.stats);}
 drawRack(p,deck,v.deck,v.stats);
 drawCargoHatch(p,deck,v.stats,v.fishingWork?.hatch??(v.boat.phase==='landing'||v.boat.mode==='landing'?cargoUnloadHatch({kind:'unload',approach:0,duration:40/(v.stats.work*v.stats.unload),elapsed:v.boat.timer??2}):0));
 if(v.boat.rival){
  const job=v.boat.deckJob,pose=v.fishingWork;
  const position=pose?.position??[-6.1,2.1,1.85],fishing=pose?.craneActive;
  const base=[-1.6,4.7,2.0],tip=fishing?[position[0],Math.max(7.05,position[1]+1.4),position[2]]:[-6.1,7.15,1.85];
  gl.uniform3fv(p.u.uCraneColor,[.57,.31,.095]);
  drawArticulatedCrane(p,deck,base,tip);
  if(pose?.visible){
   const end=[position[0],position[1]+.62,position[2]];
   cable(p,deck,tip,end,equipment.softRope);
   const cage=transform(...position);
   for(const [i,scale] of [[0,24/v.stats.length],[4,1/(1+(v.stats.length-24)*.012)],[8,7.6/v.stats.beam]])cage[i]*=scale;
   drawMesh(p,equipment.pot,multiply(deck,cage));
  }
  gl.uniform3fv(p.u.uCraneColor,craneColor(currentDesign));
  drawCrew(p,deck,w,v.entry.deckCrew,{deckJob:job},pose,v.entry.body.pitch,v.entry.body.roll);
 }else if(v.stats.id!=='nordvind'){
  gl.uniform3fv(p.u.uCraneColor,craneColor(v.stats));
  const side=workingCraneSide(v.stats.hauler,v.operation?.side),pose=v.fishingWork;
  drawSkybridgeCarriage(p,deck,v.stats,v.operation);
  drawNightglassLift(p,deck,v.stats,v.operation);
  const dual=v.stats.dualDeckCrane?dualCranePose({...v.boat,deck:v.deck,deckJob:v.operation,hour:lastCrewState?.hour},v.stats,pose):null;
  if(dual){
   drawDualDeckCrane(p,deck,dual);
   if(pose?.visible&&pose.craneActive!==false){
    const cage=suspendedCage(deck,pose),tip=v.operation?.kind==='deploy'?dual.upper.tip:dual.lower.tip;
    cable(p,identity(),worldPoint(deck,tip),worldPoint(cage,[0,1.10,0]),equipment.softRope);
    drawRiggedCage(p,cage);
   }
  }else for(const craneSide of craneSides(v.stats)){
   if((!hasRotaryCrane(v.stats)&&craneSide!==side)||!pose?.craneActive){drawParkOrReturn(p,deck,v.stats,craneSide,v.boat,lastCrewState?.hour,v.launcher);continue;}
   const tip=drawWorkingCrane(p,deck,v.stats,side,pose),position=pose.position;
   if(pose.launcher){const cage=launcherCage(p,deck,pose,v.stats);if(cage)cable(p,identity(),worldPoint(deck,tip),worldPoint(cage,[0,1.10,0]));continue;}
   const cage=transform(...position);
   for(const [i,scale] of [[0,24/v.stats.length],[4,1/(1+(v.stats.length-24)*.012)],[8,7.6/v.stats.beam]])for(let k=0;k<3;k++)cage[i+k]*=scale;
   if(pose.visible&&!pose.feeder){cable(p,identity(),worldPoint(deck,tip),worldPoint(multiply(deck,cage),[0,1.1,0]));drawMesh(p,equipment.pot,multiply(deck,cage));}
   if(pose.emptyHook)drawSkybridgeHook(p,deck,tip,pose.emptyHook);
  }
  if(pose?.launcher&&!pose.craneActive)launcherCage(p,deck,pose,v.stats);
  if(pose?.feeder){
   const cage=transform(...pose.position);
   for(const [i,scale] of [[0,24/v.stats.length],[4,1/(1+(v.stats.length-24)*.012)],[8,7.6/v.stats.beam]])for(let k=0;k<3;k++)cage[i+k]*=scale;
   drawMesh(p,equipment.pot,multiply(deck,cage));
  }
  if(v.entry.deckCrew){
   drawDeckControls(p,deck,v.stats,v.operation,v.entry.deckCrew);
   drawCrew(p,deck,w,v.entry.deckCrew,{deckJob:v.operation},pose,v.entry.body.pitch,v.entry.body.roll);
  }
  gl.uniform3fv(p.u.uCraneColor,craneColor(currentDesign));
 }if(v.reveal)contactMaterial(p,1);}
 for(const pot of v.pots)if(!pot.drift||pot.drift.found)drawPotBuoy(p,v.entry.buoy,pot,w,t);}}
 const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();running=false;terrainLoader?.close();rackInstances.close();canvas.style.display='none';canvas.dispatchEvent(new Event('scenelost'));});
 function uniforms(p,state,weather,t,eye,vp,light){p.view=vp;p.light=light;p.eye=eye;gl.useProgram(p.p);gl.uniform4fv(p.u['uRemoteLights[0]'],remoteLights);gl.uniform4fv(p.u['uQuayLights[0]'],lightAuction?auctionLights:Math.hypot(state.x-QUAY.x,state.y-QUAY.y)<950?dutchLights:noQuayLights);inverseScratch.set(currentInverse);inverseScratch[12]=inverseScratch[13]=inverseScratch[14]=0;matrix(p.u.uHullInverse,inverseScratch);gl.uniform3f(p.u.uHullOrigin,currentBoat[12],currentBoat[13],currentBoat[14]);gl.uniform4f(p.u.uLampUpgrade,lampProfile.rank,lampProfile.intensity,lampProfile.range,lampProfile.spread);gl.uniform2f(p.u.uDeckWater,deckWater.port,deckWater.starboard);gl.uniform1f(p.u.uBowWash,bowWash);gl.uniform1f(p.u.uSeaFog,seaFogStrength(weather));gl.uniform2f(p.u.uContact,1,-1);gl.uniform1f(p.u.uReflectionPass,0);gl.uniform1f(p.u.uGraphicQuality,quality);gl.uniform1f(p.u.uPlanarHeight,QUAY.deck);gl.uniform4f(p.u.uReflectionPlane,0,1,0,0);gl.uniform1f(p.u.uDeckReflectionReady,0);gl.uniform1i(p.u.uDeckReflection,8);if(p.u.uDeckReflectionVP)matrix(p.u.uDeckReflectionVP,deckReflectionVP);gl.uniform1f(p.u.uQuayReflectionReady,quayReady?1:0);gl.uniform1i(p.u.uMarineAlbedo,3);gl.uniform1i(p.u.uMarineORM,4);gl.uniform1i(p.u.uQuayReflection,5);if(p.u.uQuayReflectionVP)matrix(p.u.uQuayReflectionVP,quayVP);matrix(p.u.uVP,vp);matrix(p.u.uLightVP,light);gl.uniform1f(p.u.uTime,t);gl.uniform1f(p.u.uHullRamp,hullWaterKind(currentDesign));gl.uniform1f(p.u.uDeckSign,deckSign(currentDesign));gl.uniform4fv(p.u['uLocalLights[0]'],localLights);gl.uniform1f(p.u.uWorkRoll,crewRoll);gl.uniform3fv(p.u.uCraneColor,craneColor(currentDesign));gl.uniform4fv(p.u.uSea,seaSettings(weather));gl.uniform1fv(p.u['uWavePhase[0]'],weather.wavePhases||new Float32Array(8));gl.uniform4f(p.u.uWeather,weather.waves,weather.fog,weather.rain,weather.front);if(p.u.uSurfaceWinter)gl.uniform2fv(p.u.uSurfaceWinter,surfaceWinter(weather));gl.uniform4f(p.u.uBoat,state.x,state.y,state.heading,state.speed);gl.uniform3fv(p.u.uEye,eye);gl.uniform1i(p.u.uShadow,0);gl.uniform1f(p.u.uDaylight,daylight);gl.uniform4fv(p.u.uAtmosphere,atmosphere);gl.uniform1f(p.u.uDetailTime,t);gl.uniform1f(p.u.uLights,lightEnabled?1:0);gl.uniform1f(p.u.uHullY,lastHullY);gl.uniform4fv(p.u['uWake[0]'],wakePositions);gl.uniform4fv(p.u['uWakeInfo[0]'],wakeInfo);gl.uniform1i(p.u.uWakeCount,wakeCount);gl.uniform1f(p.u.uWakeTime,wakeTime);}
 const rackMeshes=[0,1,2].map(i=>mesh(buildRackPot(i),11,1)),rackInstances=createRackInstances(gl,rackMeshes);
 function drawVesselWinter(p,model){
  if(!winterMeshes)return;
  for(const kind of ['snow','ice'])for(let i=0;i<winterVisible[kind];i++)if(winterMeshes[kind][i].count)drawMesh(p,winterMeshes[kind][i],model);
 }
 function drawIcedVessel(p,model,s,stats){
  gl.uniform1f(p.u.uVesselIce,s.ice||0);gl.uniform1f(p.u.uHullCasualty,playerCasualty);
  drawMesh(p,vessel,model);gl.uniform1f(p.u.uHullCasualty,0);drawRack(p,currentBoat,stringFeed?.deck??s.deck,stats);
  gl.uniform1f(p.u.uVesselIce,0);
  drawVesselWinter(p,model);
 }
 function drawRack(p,model,count,design){if(isNightglass(design))return;const entry=rackInstances.get(count,design);gl.uniform1f(p.u.uInstanced,1);gl.uniform3fv(p.u.uRackScale,entry.scale);gl.uniform1f(p.u.uKind,1);modelMatrices(p,model);for(let i=0;i<3;i++){const group=entry.groups[i];if(group.count){gl.bindVertexArray(group.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,rackMeshes[i].count,group.count);}}gl.uniform1f(p.u.uInstanced,0);}
 const iceMeshes=new Map();
 function iceInstances(s,t,w){
  if(preview)return [];
  const floes=seaIceNear({x:s.x,y:s.y,hour:iceHour(s),radius:700}),active=new Set(floes.map(f=>f.id));
  for(const [id,m] of iceMeshes)if(!active.has(id)){destroyMesh(m);iceMeshes.delete(id);}
  return floes.map(f=>{
   if(!iceMeshes.has(f.id))iceMeshes.set(f.id,mesh(buildSeaIce(f.shape,f.thickness,f.variant),11,9));
   const c=Math.cos(f.heading),n=Math.sin(f.heading),r=f.radius*.57;
   const wave=(a,b)=>surfaceHeight(f.x+a*c-b*n,f.y+a*n+b*c,t,w.waves);
   const front=wave(r,0),aft=wave(-r,0),starboard=wave(0,r),port=wave(0,-r);
   const slope=d=>Math.atan2(d,r*2)*.7;
   const model=transform(f.x,(front+aft+starboard+port)*.25,f.y,f.heading,slope(front-aft),slope(port-starboard));
   return {mesh:iceMeshes.get(f.id),model};
  });
 }
 function drawSeaIce(p,instances){for(const i of instances)drawMesh(p,i.mesh,i.model);}
 function drawMesh(p,m,model){gl.uniform1f(p.u.uInstanced,0);gl.uniform1f(p.u.uKind,m.kind);modelMatrices(p,model);gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.count);}
 function emitExhaust(boat,model,outlets,dt,t,debt,engine,detail=1){
  if(!outlets.length||boat.fuel===0)return 0;
  const {load,rate,type,scale}=exhaustCue(boat,t,engine);
  debt=Math.min(5,debt+dt*rate*detail);
  while(debt>=1&&particles.length<1120){
   debt--;
   const back=-(.26+load*.91),spread=boat.rival?(random()-.5)*2.1:0;
   const vx=Math.cos(boat.heading)*back-Math.sin(boat.heading)*spread,vz=Math.sin(boat.heading)*back+Math.cos(boat.heading)*spread;
   for(const stack of outlets){
    const at=worldPoint(model,stack);
    particles.push({x:at[0]+(random()-.5)*.11,y:at[1]+.045,z:at[2]+(random()-.5)*.11,
     vx,vy:boat.rival?2.2+random()*1.2:.86+load*.8+random()*.48,vz,age:0,life:boat.rival?6+random()*3:2+random()*1.5,size:boat.rival?4.4+random()*2.8:(.55+random()*.43)*scale,type});
   }
  }
  return debt;
 }
 function emitDeckParticles(s,dt,t,f){
  if(!(dt>0))return;
  const drain=haulEffects(s.deckJob).drain;
  if(drain>0&&deckVisual?.visible){
   const at=worldPoint(currentBoat,deckVisual.position);drainDebt=Math.min(10,drainDebt+dt*155*drain);
   while(drainDebt>=1&&particles.length<1150){
    drainDebt--;
    const rim=random()*Math.PI*2,r=.34+.41*random(),cluster=random()<.22;
    particles.push({x:at[0]+Math.cos(rim)*r,y:at[1]-.58,z:at[2]+Math.sin(rim)*r,
     vx:f[0]*s.speed*.7+Math.cos(rim)*.4,vy:-.8-random()*1.5,vz:f[1]*s.speed*.7+Math.sin(rim)*.4,
     life:.54+random()*.48,age:0,size:cluster?.28:.12+random()*.16,type:1,
     floor:Math.abs(deckVisual.position[2])<3.25?at[1]-(deckVisual.position[1]-1.78)*currentBoat[5]:-Infinity});
   }
  }else drainDebt=0;
  smokeDebt=emitExhaust(s,currentBoat,stacks,dt,t,smokeDebt,damage.engine);
  for(const v of exhaustFleet)v.entry.smokeDebt=emitExhaust(v.boat,v.deckFrame,v.entry.stacks,dt,t,v.entry.smokeDebt,v.engine,v.boat.rival?1.12:.38);
  const failed=s.systemDamage?.crane?.stage==='failed';
  if(failed&&!craneFault){
   const side=workingCraneSide(currentDesign.hauler,s.deckJob?.side);
   const [x,y,z]=worldPoint(currentBoat,craneControlLocal(currentDesign,side));
   for(let i=0;i<30&&particles.length<1200;i++){
    const r=random()*Math.PI*2,v=1+random()*4;
    particles.push({x,y,z,vx:Math.cos(r)*v,vy:.6+random()*4.1,vz:Math.sin(r)*v,age:0,life:.27+random()*.55,size:.16+random()*.23,type:4});
   }
  }
  craneFault=failed;
 }
 function updateParticles(s,w,t,dt){
  const f=[Math.cos(s.heading),Math.sin(s.heading)],right=[-f[1],f[0]],motion=Math.abs(s.speed),lengthScale=currentDesign.length/24,beamScale=currentDesign.beam/7.6;
  if(dt>0&&bowSplash>.12){
   const strength=bowSplash;
   bowSplash=0;
   const width=hullWidthAt(10.5,currentDesign);
   for(let i=0,total=Math.round(28+63*strength);i<total&&particles.length<1200;i++){
    const side=i%2?1:-1,z=side*(width*.55+random()*width*.65),x=10.4+random()*1.7;
    const origin=worldPoint(currentHull,[x,1.15,z]),aft=s.speed-4-random()*8,spread=side*(.35+random()*2);
    particles.push({x:origin[0],y:Math.max(origin[1],surfaceHeight(origin[0],origin[2],t,w.waves)+.23),z:origin[2],
     vx:f[0]*aft+right[0]*spread,vy:2.8+random()*4+strength*3.2,
     vz:f[1]*aft+right[1]*spread,age:0,life:.55+random()*.8,size:.33+random()*.83,alpha:.64});
   }
  }
  emitDeckParticles(s,dt,t,f);
  const stringDrop=deckVisual?.job.longwakeFeed;
  const splash=deckVisual&&((deckVisual.job.kind==='deploy'&&(stringDrop?deckVisual.progress>.83&&deckVisual.progress<.93:deckVisual.progress>.65&&deckVisual.progress<.85))||(deckVisual.job.kind==='haul'&&deckVisual.progress<.18));const rate=motion*12+Math.max(0,w.waves-1.3)*Math.max(0,bowSensor.immersion||0)*4+(splash?100:0);spawnDebt+=dt*rate;
  while(spawnDebt>=1&&particles.length<1200){spawnDebt--;const workSplash=splash&&random()<.4,stern=!workSplash&&motion>1.2&&random()<.22,side=workSplash?workingCraneSide(currentDesign.hauler,deckVisual.job.side):random()<.5?-1:1,along=(stern?-11+random():8+random()*3)*lengthScale,offset=(stern?(random()-.5)*1.5:side*(1.5+random()*1.5))*beamScale,up=stern?.5+random()*.6:workSplash?1+random()*2:.8+random()*(1.+w.waves*.6);const origin=workSplash?multiply(currentBoat,transform(...(stringDrop?[deckVisual.position[0],.35,0]:deckVisual.position))):null;particles.push({x:origin?origin[12]:s.x+f[0]*along+right[0]*offset,y:origin?Math.max(lastHullY+.1,origin[13]):lastHullY+.25,z:origin?origin[14]:s.y+f[1]*along+right[1]*offset,vx:f[0]*s.speed*.65+right[0]*side*(1+random()*3),vy:up,vz:f[1]*s.speed*.65+right[1]*side*(1+random()*3),age:0,life:.5+random()*.8,size:.25+random()*.65});}
  spawnDebt=Math.min(spawnDebt,1);
  let n=0;
  const windAngle=(w.windDirection??240)*Math.PI/180,wx=-Math.sin(windAngle)*w.wind*.5144,wz=Math.cos(windAngle)*w.wind*.5144;
  for(let i=particles.length-1;i>=0;i--){
   const p=particles[i],type=p.type||0,smoke=type===2||type===3||type===5,drag=smoke?.24:.5,air=smoke?.42:.22;
   p.age+=dt;p.vx*=Math.exp(-dt*drag);p.vz*=Math.exp(-dt*drag);p.vx+=(wx*air-p.vx)*dt*(smoke?.32:.18);p.vz+=(wz*air-p.vz)*dt*(smoke?.32:.18);
   p.vy-=smoke?.072*dt:9.81*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
   if(p.age>p.life||(!smoke&&p.y<Math.max(p.floor??-Infinity,surfaceHeight(p.x,p.z,t,w.waves)-.1))){particles.splice(i,1);continue;}
   const remaining=1-p.age/p.life,alpha=remaining*(type===1?.71:type===2?.22:type===3?.59:type===4?.98:type===5?.63:p.alpha||.38),size=smoke?p.size+p.age*(type===5?1.9:type===3?1.07:.91):p.size;
   particleData.set([p.x,p.y,p.z,alpha,size,type],n++*6);
  }
  if(s.deckJob?.kind==='deice')for(const m of crew.members){
   if(!m.working||!m.face)continue;
   const phase=(crew.elapsed*2.1+m.role*1.7+Math.PI/2)/(2*Math.PI),age=phase-Math.floor(phase);
   if(age>.17)continue;
   const origin=multiply(currentBoat,transform(m.face[0],2.55,m.face[1]));
   for(let i=0;i<11&&n<1200;i++){const spread=age*(2+i%4);particleData.set([origin[12]+Math.sin(i*2)*spread,origin[13]+age*(2+i%7)-age*age*16,origin[14]+Math.cos(i*2)*spread,.85*(1-age/.17),.15+(i%5)*.053,0],n++*6);}
  }
  const target=s.hoseTarget,crewMember=target&&crew.members.find(m=>!m.hidden&&!m.working&&!m.sick);
  if(crewMember){const origin=multiply(currentBoat,transform(crewMember.x,3.05,crewMember.z));for(let i=0;i<44&&n<1200;i++){const u=(i+t*30)%44/44,spread=Math.sin(i*21+t*8)*u*.7;particleData.set([origin[12]+(target.x-origin[12])*u+spread,origin[13]+(surfaceHeight(target.x,target.y,t,w.waves)+2-origin[13])*u+12*u*(1-u),origin[14]+(target.y-origin[14])*u-spread,.55*(1-u*.65),.19+u*.25,0],n++*6);}}
  return n;
 }
 function drawTow(p,s,w,t,model){
  if(s.tow?.phase!=='hook'&&s.tow?.phase!=='travel')return;
  const bow=multiply(model,transform(11,1.9,0));
  const offset=23+Math.sin(t*.72)*.85,x=bow[12]+Math.cos(s.heading)*offset,y=bow[14]+Math.sin(s.heading)*offset;
  const height=surfaceHeight(x,y,t,w.waves);
  const tug=transform(x,height,y,s.heading,Math.sin(t*1.4)*.025,Math.cos(t*1.8)*.035);
  drawMesh(p,tugMesh,tug);
  const stern=multiply(tug,transform(-5.5,1.56,0)),start=[stern[12],stern[13],stern[14]];
  const progress=s.tow.phase==='hook'?Math.max(0,Math.min(1,(s.tow.elapsed-.5)/2)):1;
  if(!progress)return;
  const end=[bow[12],bow[13],bow[14]];
  const tension=Math.min(1,Math.abs(s.speed)*1.94384/13);
  const casting=s.tow.phase==='hook'&&progress<1;
  const sag=casting?-3.8*Math.sin(Math.PI*progress):2.6-1.15*tension+Math.sin(t*1.12)*.35;
  const dx=end[0]-start[0],dz=end[2]-start[2],length=Math.hypot(dx,dz)||1;
  let previous=start;
  for(let i=1;i<=18;i++){
   const u=progress*i/18,envelope=4*u*(1-u);
   const sway=Math.sin(t*1.8-u*6)*envelope*(.95-.55*tension);
   const point=[start[0]+dx*u-dz/length*sway,start[1]+(end[1]-start[1])*u-sag*envelope,start[2]+dz*u+dx/length*sway];
   cable(p,identity(),previous,point,towLineMesh);
   previous=point;
  }
 }
 const diverWardrobe=geometry();
 diverWardrobe.ellipsoid(0,1.53,0,.165,.183,.16,[.06,.105,.115]);
 diverWardrobe.box(.12,1.55,0,.10,.095,.223,[.20,.46,.54],.24);
 for(const side of [-1,1])diverWardrobe.tube([-.21,.79,side*.13],[-.21,1.47,side*.13],.115,[.87,.63,.17],10,.42);
 const diverKit=mesh(diverWardrobe.array());
 const camRig=geometry();
 camRig.box(.13,0,0,.42,.21,.23,[.075,.09,.11]);
 camRig.tube([.31,0,0],[.44,0,0],.097,[.10,.14,.17],12,.27);
 camRig.tube([.44,0,0],[.449,0,0],.079,[.20,.38,.42],12,.19);
 camRig.box(.12,.06,-.16,.16,.13,.048,[.12,.14,.17]);
 camRig.box(.12,.096,.119,.052,.038,.024,[.99,.23,.17],.25,1.55);
 const cameraRig=mesh(camRig.array());let cameraMotion={},cameraOwner=null,cameraVisual=null;

 const diverFins=geometry();diverFins.roundedBox(.17,-.37,0,.53,.065,.17,.025,[.10,.19,.20]);const finMesh=mesh(diverFins.array());
 const diveSplash=geometry();diveSplash.tube([0,0,0],[0,.045,0],.13,[.71,.89,.86],8,.22);const diveBubble=mesh(diveSplash.array());
 const researchDesign=BOATS.find(b=>b.hullStyle==='harborhand'&&b.length<35)||BOATS.find(b=>b.hullStyle==='harborhand');
 let researchMesh=null,diverVisual=null;
 const transferCrate=geometry();
 transferCrate.box(0,.41,0,1.14,.82,.82,[.37,.32,.19]);
 for(const x of [-.42,.42]){transferCrate.box(x,.43,0,.097,.87,.87,[.17,.23,.23]);transferCrate.box(x,.9,0,.094,.1,.76,[.78,.57,.16]);}
 const spareCrate=mesh(transferCrate.array());

 const auctionMeshes=new Map();
 function prepareVoyageCast(s){
  const mission=s.harborVoyage,side=workingCraneSide(currentDesign.hauler,1),base=cranePivotLocal(currentDesign,side);
  diverVisual=mission?.kind==='dive'&&!mission.result?diverStaging(mission.pose,side,base[0]):null;
  const film=mission?.kind==='documentary'&&!mission.result;
  if(cameraOwner!==mission){cameraOwner=mission;cameraMotion={};}
  if(!film)cameraVisual=null;

 }
 function drawVoyageCast(p,boat,s,w,t){
  const m=s.harborVoyage,auction=m?.kind==='auction'&&!m.result?m.market:s.auctionSight;
  if(auction&&Number.isFinite(auction.x)&&Number.isFinite(auction.y)&&Math.hypot(s.x-auction.x,s.y-auction.y)<8500){
   const angle=auction.heading||0,dx=(auction.approach?.x??auction.x)-auction.x,dz=(auction.approach?.y??auction.y)-auction.y;
   const side=dx*-Math.sin(angle)+dz*Math.cos(angle)<0?-1:1,key=[auction.length||158,auction.beam||29,side].join('/');
   if(!auctionMeshes.has(key))auctionMeshes.set(key,mesh(auctionHull(auction.length||158,auction.beam||29,side),11,0));
   drawMesh(p,auctionMeshes.get(key),transform(auction.x,surfaceHeight(auction.x,auction.y,t,w.waves)*.14,auction.y,angle,0,Math.sin(t*.38)*.002));
  }
  if(!m||m.result)return;
  if(cameraVisual&&m.kind==='documentary'){
   const a=cameraVisual,walk=Math.sin(a.stride),parts=crewMeshes[2];
   const actor=multiply(boat,transform(a.x,1.77+(a.running?Math.abs(walk)*.07:0),a.z,a.heading,a.running?-.15:-.035));
   drawMesh(p,parts.torso,actor);drawMesh(p,parts.head,actor);
   drawMesh(p,cameraRig,multiply(actor,transform(.21,a.running?1.18:1.55,.28,0,a.running?-.22+walk*.06:.04)));
   for(const side of [-1,1]){
    const leg=multiply(actor,transform(0,.78,side*.15,0,a.running?walk*.68*side:0));
    drawMesh(p,parts.thigh,leg);drawMesh(p,parts.shin,multiply(leg,transform(0,-.35,0,0,a.running?Math.max(0,-walk*side)*.75:0)));
    const arm=multiply(actor,transform(0,1.34,side*.30,0,a.running?.22-walk*.15*side:.64,side*.10));
    drawMesh(p,parts.arm,arm);drawMesh(p,parts.forearm,multiply(arm,transform(0,-.32,0,0,a.running?.75:1.48)));
   }
  }else if(diverVisual){
   for(const a of diverVisual.people){
    const figure=multiply(boat,transform(a.x,a.y,a.z,a.angle,a.lean)),parts=crewMeshes[1];
    drawMesh(p,parts.torso,figure);drawMesh(p,diverKit,figure);
    for(const side of [-1,1]){
     const upper=multiply(figure,transform(0,1.33,side*.31,0,a.recovery?-.72:a.step*side,side*.19));
     drawMesh(p,parts.arm,upper);drawMesh(p,parts.forearm,multiply(upper,transform(0,-.32,0,0,.42)));
     const leg=multiply(figure,transform(0,.78,side*.14,0,a.step*side));
     drawMesh(p,parts.thigh,leg);
     const calf=multiply(leg,transform(0,-.35,0,0,a.recovery?.21:0));
     drawMesh(p,parts.shin,calf);drawMesh(p,finMesh,calf);
    }
   }
   if(diverVisual.splash>0){
    const side=workingCraneSide(currentDesign.hauler,1),base=cranePivotLocal(currentDesign,side),center=worldPoint(boat,[base[0],0,side*5.48]);
    for(let i=0;i<Math.ceil(diverVisual.splash*12);i++){
     const a=t*2+i*2.3999,r=.66+(i%5)*.24,x=center[0]+Math.cos(a)*r,z=center[2]+Math.sin(a)*r;
     drawMesh(p,diveBubble,transform(x,surfaceHeight(x,z,t,w.waves)+.04,z));
    }
   }
  }else if(m.phase==='passenger-aboard'||m.kind==='last-voyage'&&m.passenger){
   const parts=crewMeshes[2],pivot=cranePivotLocal(currentDesign,1),figure=multiply(boat,transform(pivot[0]+1.6,1.77,-1.7,-.82+Math.sin(t*.3)*.07));
   drawMesh(p,parts.torso,figure);drawMesh(p,parts.head,figure);
   for(const side of [-1,1]){
    const upper=multiply(figure,transform(0,1.34,side*.31,0,-.12));
    drawMesh(p,parts.arm,upper);drawMesh(p,parts.forearm,multiply(upper,transform(0,-.32,0,0,side>0&&m.kind==='influencer'?-.8:.15)));
    const leg=multiply(figure,transform(0,.78,side*.14));drawMesh(p,parts.thigh,leg);drawMesh(p,parts.shin,multiply(leg,transform(0,-.35,0)));
   }
  }
  const towing=m.kind==='quiet-tow'?m.towBoat:m.kind==='handoff'?m.handoffBoat:null;
  if(towing&&researchDesign&&Math.hypot(s.x-towing.x,s.y-towing.y)<5000){
   researchMesh??=mesh(buildVessel(0,researchDesign),11,1);
   const roll=Math.sin(t*.80)*Math.min(.13,w.waves*.02);
   const root=transform(towing.x,surfaceHeight(towing.x,towing.y,t,w.waves)-.24,towing.y,towing.heading,roll*.4,roll);
   for(let k=0;k<3;k++){root[k]*=(towing.length||researchDesign.length)/24;root[4+k]*=1+((towing.length||researchDesign.length)-24)*.012;root[8+k]*=(towing.beam||researchDesign.beam)/7.6;}
   drawMesh(p,researchMesh,root);
   if(m.kind==='handoff'&&m.pose){
    const u=Math.max(0,Math.min(1,m.pose.progress||0)),lift=Math.min(1,u/.28,(1-u)/.26);
    const begin=worldPoint(root,[-3,1.8,-(m.pose.side||1)*2.65]),end=worldPoint(boat,[-4,1.8,-(m.pose.side||1)*1.5]);
    const q=Math.max(0,Math.min(1,(u-.21)/.62)),blend=q*q*(3-2*q);
    const box=begin.map((x,j)=>x+(end[j]-x)*blend);box[1]+=lift*3.4;
    drawMesh(p,spareCrate,transform(...box,towing.heading+Math.sin(t*1.1)*.025));
    const armBase=worldPoint(boat,cranePivotLocal(currentDesign,m.pose.side||1));
    cable(p,identity(),armBase,[box[0],Math.max(box[1]+1.8,armBase[1]+2.7),box[2]],equipment.rope);
    cable(p,identity(),[box[0],Math.max(box[1]+1.8,armBase[1]+2.7),box[2]],[box[0],box[1]+.86,box[2]],equipment.softRope);
   }
   if(towing.attached){
    const start=worldPoint(boat,[-10.8,2.1,0]),end=worldPoint(root,[10.8,2.1,0]);let last=start;
    for(let i=1;i<=12;i++){const u=i/12,segment=start.map((x,j)=>x+(end[j]-x)*u);
     segment[1]-=Math.sin(u*Math.PI)*Math.max(.35,2.0-(towing.strain||0));
     cable(p,identity(),last,segment,equipment.softRope);last=segment;
    }
   }
  }
 }
 let replacementPosition=null;
 function drawReplacement(p,t){
  const pose=replacementPosition;
  if(!pose)return;
  const {x:hx,y:hy,height:altitude,heading,crewHeight:height}=pose;
  drawMesh(p,helicopter,transform(hx,altitude,hy,heading));
  drawMesh(p,rotors,transform(hx,altitude,hy,t*22));
  if(height===null)return;
  cable(p,identity(),[hx,altitude-1,hy],[hx,height+1.35,hy],equipment.softRope);
  const root=transform(hx,height,hy,heading),parts=crewMeshes[0];
  drawMesh(p,parts.torso,root);drawMesh(p,parts.head,root);
  for(const side of [-1,1]){
   drawMesh(p,parts.arm,multiply(root,transform(0,1.34,side*.32,0,-.55)));
   const leg=multiply(root,transform(0,.78,side*.15));
   drawMesh(p,parts.thigh,leg);drawMesh(p,parts.shin,multiply(leg,transform(0,-.36,0)));
  }
 }
 function drawCrew(p,boat,w,crewModel=crew,vesselState=lastCrewState,workPose=deckVisual,pitch=crewPitch,roll=crewRoll){for(const m of crewModel.members){
 const event=vesselState?.overboard,victim=!!event&&!(event.phase==='flight'&&event.elapsed>=event.flightSeconds+REPLACEMENT_HOVER)&&m===crewModel.members[0];
 if(victim&&event.phase!=='fall'||!victim&&m.hidden)continue;
 const operation=vesselState?.deckJob||(crewModel.job?{kind:crewModel.job.kind,elapsed:crewModel.workTime,duration:crewModel.job.duration}:null);
 const parts=crewMeshes[m.role],pose=crewPose(m,crewModel.elapsed,w.waves,operation);
 const planted=victim?null:haulingStance(m,pose,workPose,operation?.kind==='haul');
 const root=victim?multiply(boat,transform(-4,1.77+Math.sin(Math.PI*Math.min(1,event.elapsed/2.4))*.9-Math.max(0,event.elapsed-1.8)**2*.9,event.side*(2.6+event.elapsed*.85),event.side*Math.PI/2,event.elapsed*.65)):multiply(boat,transform(m.x,1.77+pose.bob-(planted?.sink||0),m.z,m.heading,pose.lean-pitch*.55-(planted?.lean||0),roll*.35));
  for(const offset of [0,4,8]){const len=Math.hypot(root[offset],root[offset+1],root[offset+2]);for(let k=0;k<3;k++)root[offset+k]/=len;}
  if(m.sick==='retching'&&m.sickTime%2.2<.65)for(let i=0;i<7;i++){const age=(m.sickTime%2.2+i*.055)% .65,drop=transform(.35+age*.9,1.55-age*age*4.5,Math.sin(i*2)*.05);drawMesh(p,equipment.retch,multiply(root,drop));}
  if(m.task==='lash'&&m.working&&m.face)cable(p,boat,[m.x,2.8,m.z],[m.face[0],2.65,m.face[1]],equipment.softRope);
  const atEase=!victim&&!m.moving&&!m.working&&!m.sick;
  const glance=atEase?Math.sin(crewModel.elapsed*.62+m.role*2.15)*.29:0;
  const glanceAtPot=planted&&workPose?.position?Math.atan2(workPose.position[2]-m.z,workPose.position[0]-m.x)-m.heading:0;
  const look=planted?Math.max(-.35,Math.min(.35,Math.atan2(Math.sin(glanceAtPot),Math.cos(glanceAtPot)))):glance;
  const head=atEase||planted?multiply(root,multiply(transform(0,1.50,0,look,planted?.headPitch??Math.sin(crewModel.elapsed*.45+m.role)*.037),transform(0,-1.50,0))):root;
  drawMesh(p,parts.torso,root);drawMesh(p,parts.head,head);
  for(const side of [-1,1]){
   const forward=planted?.side===side;
   const legAngle=pose.leg*side+(planted?(forward?planted.lead:-planted.lead*.32):0);
   const knee=planted?-(forward?planted.knee:planted.knee*.50):Math.max(0,-legAngle)*1.1;
   const leg=multiply(root,transform(0,.78,side*(.15+w.waves*.012+(planted?.stance||0)),0,legAngle,0));
   drawMesh(p,parts.thigh,leg);drawMesh(p,parts.shin,multiply(leg,transform(0,-.36,0,0,knee,0)));
   const active=m.working&&pose.action!=='watch',guiding=active&&vesselState?.deckJob?.kind==='haul'&&m.role===1&&workPose?.sequence>.25&&workPose.sequence<.48;
   const reach=guiding?Math.sin((workPose.sequence-.25)/.23*Math.PI):0;
   const rest=atEase?(.07+.14*Math.sin(m.role*2.6+side*.82)):0,angle=active?pose.arm+(side<0?.18:0)+reach*.43:pose.arm*side+pose.brace+rest;const upper=multiply(root,transform(0,1.34,side*.32,0,angle+(planted&&forward?planted.arm:0),side*(pose.brace*.4+(atEase?.045:0))));drawMesh(p,parts.arm,upper);const forearm=multiply(upper,transform(0,-.32,0,0,active?.65-reach*.36:planted&&forward?.36:.18,0));drawMesh(p,parts.forearm,forearm);
   if(active&&pose.action==='ice'&&side===1)drawMesh(p,mallet,multiply(forearm,transform(0,-.29,0,0,-.65,0)));}
 }}
 function drawArticulatedCrane(p,boat,base,tip,heavy=false,compact=false,model=crane,rig=deckCraneRig(base,tip,heavy,compact)){
  const {heading,elbow,primary,pitch,reach,sleeve,axis,extensions,rams,bore}=rig;
  const draw=(m,at,yaw,angle,length=1,scale=bore)=>{
   const pose=transform(...at,yaw,angle);
   for(let k=0;k<3;k++){pose[k]*=length;pose[4+k]*=scale;pose[8+k]*=scale;}
   drawMesh(p,m,multiply(boat,pose));
  };
  const extensionHeading=Math.atan2(axis[2],axis[0]),extensionPitch=Math.atan2(axis[1],Math.hypot(axis[0],axis[2]));
  draw(model.swivel,base,heading,0,bore);
  draw(model.hinge,base,heading,0,bore);
  draw(model.primary,base,heading,pitch,primary);
  // Only draw the outermost nested sleeve at each extension origin.
  for(let i=0;i<extensions.length;i++){
   const at=extensions[i];
   if(i>1&&at.every((v,k)=>Math.abs(v-extensions[i-1][k])<.00001))continue;
   draw(model.sleeve,at,extensionHeading,extensionPitch,Math.min(sleeve,reach),bore*Math.max(.26,.87-i*.11));
  }
  draw(model.hinge,elbow,heading,0,bore*.93);
  draw(model.sheave,tip,extensionHeading,extensionPitch,bore);
  for(const [i,[a,b]] of rams.entries()){
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],run=Math.hypot(x,z),length=Math.hypot(run,y);
   if(length<.025)continue;
   const yaw=Math.atan2(z,x),lift=Math.atan2(y,run),barrel=Math.min(length,(i===0?1.13:.84)*bore);
   draw(model.barrel,a,yaw,lift,barrel);
   if(length>barrel+.008){
    const mouth=a.map((v,k)=>v+(b[k]-v)*barrel/length);
    draw(model.rod,mouth,yaw,lift,length-barrel);
   }
  }
 }
 const craneSides=design=>design.hullStyle==='harborhand'?[]:hasDualCranes(design)?[-1,1]:[workingCraneSide(design.hauler)];
 function drawNightglassLift(p,boat,design,job){
  if(isNightglass(design))drawMesh(p,equipment.bowLift,multiply(boat,transform(NIGHTGLASS_LIFT.x,nightglassLiftY(job),NIGHTGLASS_LIFT.z)));
 }
 function drawSkybridgeCarriage(p,boat,design,job){
  if(!isSkybridge(design))return;
  const {x,door}=skybridgeTransfer(job),z=SKYBRIDGE_FEED.z,{doorX,doorBottom,doorTravel}=SKYBRIDGE_BAY;
  drawMesh(p,equipment.skyFeeder,multiply(boat,transform(x,1.72,z)));
  drawMesh(p,equipment.skyShutter,multiply(boat,transform(doorX,doorBottom+door*doorTravel,z)));
 }
 function drawSkybridgeHook(p,boat,tip,position){
  cable(p,boat,tip,position);
  const hook=transform(...position,Math.PI*.5);
  for(let i=0;i<11;i++)if(i%4!==3)hook[i]*=.4;
  drawMesh(p,equipment.hook,multiply(boat,hook));
 }
 function drawIronlineTrolley(p,boat,design,staging,job){
  if(!isIronline(design))return;
  const {z,hookY}=ironlineTrolleyPose(staging,job),x=-5.35;
  drawMesh(p,gantryTrolley,multiply(boat,transform(x,5.84,z)));
  cable(p,boat,[x,5.65,z],[x,hookY,z],equipment.softRope);
  const hook=transform(x,hookY,z);
  hook[0]*=.46;hook[5]*=.46;hook[10]*=.46;
  drawMesh(p,equipment.hook,multiply(boat,hook));
 }
 function drawDeckControls(p,boat,design,job,crewModel){
  const workingSide=workingCraneSide(design.hauler,job?.side);
  for(const side of craneSides(design)){
   const controlRoot=multiply(boat,transform(...craneControlLocal(design,side)));
   drawMesh(p,equipment.craneControls,controlRoot);
   const operator=(!job?.longwakeFeed||job.longwakeFeed==='load'&&job.elapsed/job.duration<.42)&&crewModel?.members.find(m=>m.task==='crane'&&m.working);
   for(const z of [-.13,.13])drawMesh(p,equipment.controlLever,multiply(controlRoot,transform(0,.12,z,0,(hasRotaryCrane(design)||side===workingSide)&&operator?Math.sin(crewModel.elapsed*1.5+z)*.12:0,0)));
  }
 }
 function drawIdleCrane(p,boat,design,side,pose=craneParkPose(design,side)){
  const {position,craneTip}=pose;
  drawArticulatedCrane(p,boat,cranePivotLocal(design,side),craneTip,hasRotaryCrane(design),isDeepwell(design)||isNightglass(design)||isSplitBow(design));
  if(isSkybridge(design))drawSkybridgeHook(p,boat,craneTip,position);
  else cable(p,boat,craneTip,position);
 }
 function drawParkOrReturn(p,boat,design,side,vessel,hour,launcher=null){
  if(launcher&&launcher.mount.side===side&&launcher.progress>=.50){
   const rest=craneParkPose(design,side),from=launcher.mount.load;
   const q=Math.max(0,Math.min(1,(launcher.progress-.50)/.22)),blend=q*q*(3-2*q);
   const bridge=(a,b)=>a.map((v,i)=>v+(b[i]-v)*blend);
   drawIdleCrane(p,boat,design,side,{position:bridge([from[0],from[1]+1.12,from[2]],rest.position),
    craneTip:bridge([from[0],Math.max(from[1]+1.10,4.85),from[2]],rest.craneTip)});
   return;
  }
  drawIdleCrane(p,boat,design,side,returningCranePose(vessel,design,side,hour)||(hasRotaryCrane(design)?returningCranePose(vessel,design,-side,hour):null)||undefined);
 }
 function drawWorkingCrane(p,boat,design,side,pose){
  const position=pose.position,pivot=cranePivotLocal(design,side);
  const compact=isDeepwell(design)||isNightglass(design)||isSplitBow(design);
  const tipHeight=Math.max(compact?4.2:isIronline(design)?6.78:6.2,position[1]+(compact?1.38:1.7)*rackScale(design)[1]),tip=pose.craneTip||[position[0],tipHeight,position[2]];
  drawArticulatedCrane(p,boat,pivot,tip,hasRotaryCrane(design),compact);
  return tip;
 }
 function drawCargoHatch(p,boat,design,opening){
  drawMesh(p,equipment.lid,multiply(boat,transform(...cargoHatchPosition(design,opening))));
 }
 function suspendedCage(boat,pose){
  const at=pose.launcher?transform(...pose.position,pose.heading,0,pose.roll):transform(...pose.position,0,pose.tip,pose.tilt||0);
  const cage=multiply(boat,at);
  for(const offset of [0,4,8]){
   const scale=Math.hypot(cage[offset],cage[offset+1],cage[offset+2]);
   for(let k=0;k<3;k++)cage[offset+k]/=scale;
  }
  return cage;
 }
 function drawRiggedCage(p,cage){
  drawMesh(p,equipment.pot,cage);
  for(const x of [-.67,.67])for(const z of [-.67,.67])cable(p,cage,[x,.61,z],[0,1.10,0],equipment.potStrop);
 }
 function drawDualDeckCrane(p,boat,visual){
  if(!dualCraneMeshes){
   const parts=buildDualCraneArt(),arm=models=>Object.fromEntries(Object.entries(models).map(([name,data])=>[name,mesh(data,11,0)]));
   dualCraneMeshes={pedestal:mesh(parts.pedestal,11,0),spacer:mesh(parts.spacer,11,0),lower:arm(parts.lower),upper:arm(parts.upper)};
  }
  const {lower,upper,floor}=visual;
  for(const [part,from,to] of [['pedestal',floor,lower.base[1]],['spacer',lower.base[1],upper.base[1]]]){
   const m=transform(lower.base[0],from,lower.base[2]);
   for(let i=4;i<7;i++)m[i]*=to-from;
   drawMesh(p,dualCraneMeshes[part],multiply(boat,m));
  }
  for(const key of ['lower','upper']){
   const arm=visual[key];
   drawArticulatedCrane(p,boat,arm.base,arm.tip,false,false,dualCraneMeshes[key],arm.rig);
   if(arm.main)continue; // existing primary load path draws its own rope, hook and pot once
   if(arm.secondary&&arm.pose.visible){
    const cage=suspendedCage(boat,arm.pose);
    cable(p,identity(),worldPoint(boat,arm.tip),worldPoint(cage,[0,1.10,0]),equipment.softRope);
    drawRiggedCage(p,cage);
   }else{
    const end=arm.returning?arm.pose.position:[arm.tip[0],arm.tip[1]-.65,arm.tip[2]];
    cable(p,boat,arm.tip,end);
    drawMesh(p,equipment.hook,multiply(boat,transform(...end,arm.rig.heading)));
   }
  }
 }
 function drawEquipment(p,boat){
  const job=lastCrewState?.deckJob,pose=deckVisual||towedNetPose(lastCrewState,currentDesign)||diverVisual?.crane,side=workingCraneSide(currentDesign.hauler,pose?.job?.side);
  drawDeckControls(p,boat,currentDesign,job,crew);
  drawLauncher(p,boat,launcherVisual);
  drawSkybridgeCarriage(p,boat,currentDesign,job);
  drawNightglassLift(p,boat,currentDesign,job);
  drawIronlineTrolley(p,boat,currentDesign,lastCrewState?.ironlineStage,job);
  for(const at of lineHaulerMounts(currentDesign)){
   const [x,y,z]=at,mountSide=z<0?-1:1;
   const active=haulerAtWork(currentDesign,job,at),jolt=active?winchMotion.jolt:0;
   drawMesh(p,equipment.haulerRotor,multiply(boat,transform(...at,0,haulerAngles[+(mountSide>0)],jolt*.125)));
   if(active){
    const points=[[x,y+.38,z+mountSide*.7],[x,y+.38,z+.04*jolt],[x-.38,y-.11*jolt,z],[x,y-.38,z-.04*jolt],[x-.3,1.86,z-mountSide*.75]];
    for(let i=1;i<points.length;i++)cable(p,boat,points[i-1],points[i],equipment.softRope);
   }
  }
  if(dualCraneVisual)drawDualDeckCrane(p,boat,dualCraneVisual);
  else for(const craneSide of craneSides(currentDesign)){
   if((!hasRotaryCrane(currentDesign)&&craneSide!==side)||!(pose&&pose.craneActive!==false)){
    if(stringFeed?.crane)drawIdleCrane(p,boat,currentDesign,craneSide,stringFeed.crane);
    else drawParkOrReturn(p,boat,currentDesign,craneSide,lastCrewState,lastCrewState?.hour,launcherVisual);
   }
  }
  const position=pose?.position,working=pose&&pose.craneActive!==false;
  const tip=working?(dualCraneVisual?(job?.kind==='deploy'?dualCraneVisual.upper.tip:dualCraneVisual.lower.tip):drawWorkingCrane(p,boat,currentDesign,side,pose)):null;
  const end=tip?[position[0],position[1]+1.1/Math.hypot(boat[4],boat[5],boat[6]),position[2]]:null;
  const cage=pose?.visible?suspendedCage(boat,pose):null;
  for(const item of stringFeed?.pots??[]){
   const local=transform(...item.position,0,0,item.tip),scale=rackScale(currentDesign);
   for(const [i,offset] of [0,4,8].entries())for(let j=0;j<3;j++)local[offset+j]*=scale[i];
   drawMesh(p,equipment.pot,multiply(boat,local));
  }
  if(pose?.emptyHook&&tip)drawSkybridgeHook(p,boat,tip,pose.emptyHook);
  else if(cage&&tip)cable(p,identity(),worldPoint(boat,tip),worldPoint(cage,[0,1.10,0]));
  else if(tip){
   const belly=[(tip[0]+end[0])*.5+.055*Math.sin(lastTime*1.17),(tip[1]+end[1])*.5,(tip[2]+end[2])*.5+Math.sin(lastTime*1.8)*.10];
   cable(p,boat,tip,belly);cable(p,boat,belly,end);
  }
  if(isLongwake(currentDesign)&&(job?.longwake&&(job.longwakeFeed!=='load'||job.elapsed/job.duration>.62)||lastCrewState?.longwakeWork?.mode==='set'&&lastCrewState.longwakeWork.staged||lastCrewState?.longwakeWork?.hooked||job?.longwakeHaul&&!job.lineLost&&job.elapsed/job.duration>.30)){
   const a=worldPoint(boat,LONGWAKE_GEAR.roller),b=worldPoint(boat,[-17,.2,0]),c=worldPoint(boat,[-23,.0,0]);
   b[1]=surfaceHeight(b[0],b[2],lastTime,currentWaves)+.08;c[1]=surfaceHeight(c[0],c[2],lastTime,currentWaves)+.03;
   cable(p,identity(),a,b,equipment.softRope);cable(p,identity(),b,c,equipment.softRope);
  }
  drawCargoHatch(p,boat,currentDesign,pose?.hatch??cargoUnloadHatch(job));
  if(pose?.hook){const yaw=Math.atan2(boat[2],boat[0]),toSea=local=>{const at=multiply(boat,transform(local[0],0,local[2])),x=at[12],z=at[14];return [x,surfaceHeight(x,z,lastTime,currentWaves)+local[1],z];},origin=multiply(boat,transform(...(pose.hand||[-3.8,3.1,2.65]))),anchor=[origin[12],origin[13],origin[14]],end=toSea(pose.hook);drawMesh(p,equipment.hook,transform(...end,yaw,.4,0));for(let i=0;i<8;i++){const at=t=>{const v=anchor.map((x,k)=>x+(end[k]-x)*t);v[1]-=Math.sin(t*Math.PI)*.3;return v;};const a=at(i/8),b=at((i+1)/8),dy=b.map((v,k)=>v-a[k]),len=Math.hypot(...dy);if(len<.001)continue;const y=dy.map(v=>v/len),base=Math.abs(y[1])>.9?[1,0,0]:[0,1,0],x=[base[1]*y[2]-base[2]*y[1],base[2]*y[0]-base[0]*y[2],base[0]*y[1]-base[1]*y[0]],xl=Math.hypot(...x);for(let k=0;k<3;k++)x[k]/=xl;const z=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],m=new Float32Array([x[0],x[1],x[2],0,dy[0],dy[1],dy[2],0,z[0],z[1],z[2],0,...a,1]);drawMesh(p,equipment.throwLine,m);}
   if(pose.dragBuoy)drawMesh(p,buoy,transform(...toSea(pose.dragBuoy),yaw));}

  if(cage){drawMesh(p,equipment.pot,cage);if(!pose.feeder&&(!pose.launcher||pose.craneActive))for(const x of [-.67,.67])for(const z of [-.67,.67])cable(p,cage,[x,.61,z],[0,1.10,0],equipment.potStrop);if(pose.job.kind==='haul'){const q=pose.sequence,remaining=q<.48?1:Math.max(0,1-(q-.48)/.3),count=Math.ceil(Math.min(18,Math.ceil((pose.job.catchKg||0)/3))*remaining);for(let i=0;i<count;i++){const x=((i%4)-1.5)*.34,z=(Math.floor(i/4)%4-1.5)*.32,y=-.42+Math.floor(i/16)*.15;drawMesh(p,equipment.crab,multiply(cage,transform(x,y,z,i*2.1+Math.sin(crew.elapsed*1.5+i)*.07)));}}}
  if(pose?.crabs){const count=Math.min(14,Math.ceil((pose.job.catchKg||0)/4));for(let i=0;i<count;i++){const phase=(pose.sequence*16+i*.13)%1,sorting=pose.sequence<.66,hole=cargoHatchLocal(currentDesign),x=hole.x+Math.sin(i*2.3)*.55,z=hole.z+.05+Math.cos(i*1.8)*.55,y=sorting?3.2-phase*.8:2.3-phase*2.2;drawMesh(p,equipment.crab,multiply(boat,transform(x,y,z,i*2.1,sorting?phase*.3:phase*2)));}}
 }
 function cable(p,boat,a,b,which=equipment.rope){const y=b.map((v,i)=>v-a[i]),len=Math.hypot(...y);if(len<.001)return;const axis=y.map(v=>v/len),ref=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0],x=[ref[1]*axis[2]-ref[2]*axis[1],ref[2]*axis[0]-ref[0]*axis[2],ref[0]*axis[1]-ref[1]*axis[0]],xl=Math.hypot(...x);for(let i=0;i<3;i++)x[i]/=xl;const z=[x[1]*axis[2]-x[2]*axis[1],x[2]*axis[0]-x[0]*axis[2],x[0]*axis[1]-x[1]*axis[0]],m=new Float64Array([...x,0,...y,0,...z,0,...a,1]);drawMesh(p,which,multiply(boat,m));}
 function fittings(p,boat,s,w,t){const hull=fishingHullProfile(currentDesign);
  const door=isSkybridge(currentDesign)||isNightglass(currentDesign)?transform(hull.door.face+.020,1.77,hull.door.z+.53,Math.PI-crew.door*Math.PI/2):hull?transform(hull.cabin.aft-.016,1.77,hull.door.z-.53,crew.door*Math.PI/2):transform(workX(currentDesign,.02),1.82,currentDesign.forwardWork?2.18:1.12,currentDesign.forwardWork?Math.PI*(1-crew.door/2):crew.door*Math.PI/2);
  drawMesh(p,equipment.door,multiply(currentBoat,door));if(currentDesign.id!=='nordvind')return;for(const side of [-1,1])for(let i=0;i<5;i++){const pose=fenderPose(i,side,t,w.waves,crewPitch,crewRoll,s.speed,currentDesign),body=fenderMotion[i+(side>0?5:0)],m=transform(pose.x,pose.y,pose.z,0,body.fore,body.swing);drawMesh(p,equipment.fender,multiply(boat,m));const top=multiply(m,transform(0,.12,0)),end=[top[12],top[13],top[14]],points=ropePoints(pose.anchor,end,t,i+side*3);for(let j=1;j<points.length;j++)cable(p,boat,points[j-1],points[j],equipment.softRope);}}
 function drawTowedNet(p,s,t,w,pose){
  const hull=currentDesign,near=multiply(currentBoat,transform(...pose.position)),crane=[near[12],near[13]+.7,near[14]];
  const meshLine=(a,b)=>cable(p,identity(),a,b,equipment.netLine);
  const trail=salmonTowPoint(s,hull),direction=[Math.cos(s.heading),Math.sin(s.heading)];
  if(pose.spread>.015){
   const sample=(u,v)=>{
    const across=v*(4.4*(1-u)+.9*u)*pose.spread,back=(8+u*15)*pose.spread;
    const x=crane[0]+(trail.x-crane[0])*pose.spread-direction[0]*back-direction[1]*across;
    const z=crane[2]+(trail.y-crane[2])*pose.spread-direction[1]*back+direction[0]*across;
    return [x,surfaceHeight(x,z,t,w.waves)+.4-.95*Math.sin(Math.PI*u)*(1-v*v),z];
   };
   for(const side of [-1,1])meshLine(crane,sample(0,side));
   for(let i=0;i<=8;i++){
    const u=i/8;
    for(let j=0;j<6;j++)meshLine(sample(u,j/3-1),sample(u,(j+1)/3-1));
    if(i===0||i===4)for(const side of [-1,1])drawMesh(p,buoy,transform(...sample(u,side)));
   }
   for(let j=0;j<=6;j++)for(let i=0;i<8;i++)meshLine(sample(i/8,j/3-1),sample((i+1)/8,j/3-1));
  }
  if(!pose.bag)return;
  const bag=[crane[0],crane[1]-.9,crane[2]],width=1.2*(1-.55*pose.spill),height=1.8*(1-.46*pose.spill);
  const ring=(i,j)=>{const phase=j*Math.PI/5,r=width*Math.sin(i*Math.PI/6);return [bag[0]+r*Math.cos(phase),bag[1]-height*i/6,bag[2]+r*Math.sin(phase)];};
  meshLine(crane,ring(0,0));
  for(let i=0;i<6;i++)for(let j=0;j<10;j++){meshLine(ring(i,j),ring(i+1,j));if(i)meshLine(ring(i,j),ring(i,j+1));}
  const fishCount=Math.min(25,Math.ceil(pose.fishKg/10));
  for(let i=0;i<fishCount;i++){
   const drip=pose.spill*1.65-i/Math.max(1,fishCount)*.65;
   if(drip>=1)continue;
   const spilling=drip>0,x=bag[0]+Math.sin(i*2.7)*width*.61,z=bag[2]+Math.cos(i*2.7)*width*.61,y=spilling?bag[1]-height*.7-drip*1.7:bag[1]-height*(.3+(i%5)*.105);
   drawMesh(p,equipment.fish,transform(x,y,z,s.heading+i*.78+(spilling?drip*2:0),spilling?drip*1.5:0));
  }
 }
 function drawNets(p,s,t,w){const towed=towedNetPose(s,currentDesign);if(towed)drawTowedNet(p,s,t,w,towed);const job=s.deckJob,pose=netWorkPose(job),nets=(s.nets||[]).filter(n=>!isTowedNet(n));if(job?.kind==='netSet'&&!job.towed)nets.push({x:job.x,y:job.y});const outlet=multiply(currentBoat,transform(-11.2,2.6,-1.1)),end=[outlet[12],outlet[13],outlet[14]];for(const n of nets){const active=pose&&(job.kind==='netSet'||n.id===job.netId),fraction=active?pose.deployed:1,span=36*fraction,anchor=active&&job.kind==='netHaul'?{x:n.x+(end[0]-n.x)*pose.progress,y:n.y+(end[2]-n.y)*pose.progress}:n,point=(x,z)=>[x,surfaceHeight(x,z,t,w.waves)+.12+(active?pose.lift:0),z];if(fraction<.01)continue;for(const z of [-2.5,2.5]){let prior=point(anchor.x-span/2,anchor.y+z);for(let i=1;i<=12;i++){const next=point(anchor.x-span/2+span*i/12,anchor.y+z);cable(p,identity(),prior,next,equipment.softRope);prior=next;}}for(let i=0;i<=12;i++){const x=anchor.x-span/2+span*i/12;cable(p,identity(),point(x,anchor.y-2.5),point(x,anchor.y+2.5),equipment.softRope);if(i%3===0)drawMesh(p,buoy,transform(x,point(x,anchor.y)[1],anchor.y));}if(active){const near=point(anchor.x,anchor.y);for(const side of [-1,1])cable(p,identity(),[near[0],near[1],near[2]+side*2.5],[end[0],end[1],end[2]+side*.45],equipment.softRope);for(let i=0;i<8;i++){const u=i/8,a=[near[0]+(end[0]-near[0])*u,near[1]+(end[1]-near[1])*u,near[2]+(end[2]-near[2])*u];cable(p,identity(),[a[0],a[1],a[2]-(2.5-u*2)],[a[0],a[1],a[2]+(2.5-u*2)],equipment.softRope);}const marker=multiply(currentBoat,transform(-7.75+Math.cos(pose.drumAngle)*.74,2.8+Math.sin(pose.drumAngle)*.74,-1));cable(p,identity(),[marker[12],marker[13],marker[14]-.5],[marker[12],marker[13],marker[14]+.5]);}}}

 function drawDockWorker(p,quay,u,v,heading,t,i,{walking=false,carrying=false,pushing=false,reaching=0}={}){
  const at=quayPoint(u,v,quay),pose=crewPose({role:i%3,moving:walking,working:!walking,phase:t*4.4+i},t,.3);
  const root=transform(at.x,quay.deck+pose.bob,at.y,heading,pose.lean*.38),parts=crewMeshes[i%3];
  let hand;
  drawMesh(p,parts.torso,root);drawMesh(p,parts.head,root);
  for(const side of [-1,1]){
   const leg=multiply(root,transform(0,.78,side*.15,0,pose.leg*side));
   drawMesh(p,parts.thigh,leg);
   drawMesh(p,parts.shin,multiply(leg,transform(0,-.36,0,0,Math.max(0,-pose.leg*side)*1.1)));
   const arm=multiply(root,transform(0,1.34,side*.32,0,reaching|| (carrying||pushing?1.48:walking?pose.arm*side:.22)));
   const forearm=multiply(arm,transform(0,-.32,0,0,reaching?.32:carrying?.36:.19));
   drawMesh(p,parts.arm,arm);drawMesh(p,parts.forearm,forearm);
   if(side<0&&reaching)hand=worldPoint(forearm,[0,-.31,0]);
  }
  if(carrying)drawMesh(p,equipment.tote,multiply(root,transform(.53,1.04,0)));
  if(pushing){drawMesh(p,equipment.trolley,multiply(root,transform(.8,0,0)));drawMesh(p,equipment.tote,multiply(root,transform(.9,.55,0)));}
  return hand;
 }
 const quayCenterOffset=(berth,quay)=>(berth.x-quay.x)*quay.tx+(berth.y-quay.y)*quay.ty;
 function harborPeople(p,s,t){
  const quay=QUAY;
  if(Math.hypot(s.x-quay.x,s.y-quay.y)>650)return;
  const unloading=s.deckJob?.kind==='unload'&&s.deckJob.elapsed>s.deckJob.approach;
  const berth=canonicalBerth(s.deckJob?.berth||s.moored||quay,s.career?.boat);
  const along=Math.max(-270,Math.min(68,quayCenterOffset(berth,quay)));
  for(let i=0;i<5;i++){
   const phase=t*(unloading?.075:.043)+i*2.1,walking=i<2||i===4,u=i<2?-20+12*Math.sin(phase):i===2?13:i===3?20:25+8*Math.sin(phase),v=i<4?4:11;
   const heading=quay.heading+(walking?(Math.cos(phase)>0?0:Math.PI):-Math.PI/2);
   drawDockWorker(p,quay,u+along,v,heading,t,i,{walking,carrying:i<2&&unloading&&Math.cos(phase)<0,pushing:i===4});
  }
 }
 function drawDockhand(p,t,vesselModel){
  if(!dockhand)return;
  const {bollardAlong,bollardAcross,along,across,tension}=dockhand;
  const anchor=quayPoint(bollardAlong,bollardAcross),bollard=[anchor.x,QUAY.deck+.43,anchor.y];
  const hand=drawDockWorker(p,QUAY,along,across,QUAY.heading-Math.PI/2,t,1,{walking:tension<.55,reaching:tension<.98?1.13+tension*.55:0});
  if(tension<.20)return;
  const side=Math.sign(-vesselModel[8]*QUAY.ty+vesselModel[10]*QUAY.tx)||1;
  const x=currentDesign.bowDock?10.3:7.7;
  const cleat=multiply(vesselModel,transform(x,2.25,side*(hullWidthAt(x,currentDesign)-.08)));
  drawMesh(p,mooringCleat,cleat);
  const fairlead=worldPoint(cleat,[0,.15,0]);
  const end=hand&&tension<.98?hand:bollard;
  const points=ropePoints(fairlead,end,t,0,5);
  for(let i=1;i<points.length;i++)cable(p,identity(),points[i-1],points[i],mooringLine);
  if(hand&&tension>.84&&tension<.98)cable(p,identity(),hand,bollard,mooringLine);
 }
 function drawHarborCrane(p,s){
 const job=s.deckJob?.kind==='unload'?s.deckJob:null, actual=job?.berth||BERTH;
 const slot=job?canonicalBerth(actual,s.career?.boat):null;
 for(const quay of PORT_QUAYS){if(Math.hypot(s.x-quay.x,s.y-quay.y)>1200)continue;for(const berth of berthsAt(quay)){const j=slot&&Math.hypot(slot.x-berth.x,slot.y-berth.y)<1?job:null,q=j?Math.max(0,Math.min(1,(j.elapsed-j.approach)/Math.max(1,j.duration-j.approach))):0,phase=Math.min(.999999,q),active=j&&j.elapsed>=j.approach,e=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},swing=!active?0:phase<.38?0:phase<.6?e((phase-.38)/.22):phase<.9?1:1-e((phase-.9)/.1),along=(berth.x-quay.x)*quay.tx+(berth.y-quay.y)*quay.ty,mast=quayPoint(along,8,quay),drop=quayPoint(along-14,21,quay),pickup=j&&(isNightglass(currentDesign)||isSplitBow(currentDesign))?(()=>{const hole=cargoHatchLocal(currentDesign),x=hole.x*currentDesign.length/24,z=hole.z*currentDesign.beam/7.6,c=Math.cos(actual.heading),s=Math.sin(actual.heading);return {x:actual.x+c*x-s*z,y:actual.y+s*x+c*z};})():j&&currentDesign?.bowDock
   ?{x:actual.x+Math.cos(actual.heading)*currentDesign.length*.31,y:actual.y+Math.sin(actual.heading)*currentDesign.length*.31}:berth,
   target={x:pickup.x+(drop.x-pickup.x)*swing,y:pickup.y+(drop.y-pickup.y)*swing},angle=Math.atan2(target.y-mast.y,target.x-mast.x),tip=[target.x,24+PORT_CRANE_SHEAVE_HEIGHT,target.y],arm=transform(mast.x,24,mast.y,angle);drawMesh(p,portCraneHead,arm);for(const k of [0,1,2])arm[k]*=Math.hypot(target.x-mast.x,target.y-mast.y)/3;drawMesh(p,portBoom,arm);const low=Math.max(3,lastHullY+3),height=!active?18:phase<.2?18-e(phase/.2)*(18-low):phase<.38?low+e((phase-.2)/.18)*(18-low):phase<.6?18:phase<.76?18-e((phase-.6)/.16)*9:phase<.81?9:phase<.9?9+e((phase-.81)/.09)*9:18,sway=active?Math.sin(lastTime*1.7)*.12*Math.sin(phase*Math.PI):0,end=[tip[0]+sway,height,tip[2]+sway*.5];cable(p,identity(),tip,[end[0],end[1]+1.1,end[2]]);drawMesh(p,portCraneHook,transform(...end,angle));if(quay===QUAY){
   const aux=worldPoint(arm,PORT_CRANE_AUX_SHEAVE),auxEnd=[aux[0],aux[1]-10.9,aux[2]];
   cable(p,identity(),aux,auxEnd);
   const idleHook=transform(auxEnd[0],auxEnd[1]-.605,auxEnd[2],angle);
   for(const k of [0,1,2,4,5,6,8,9,10])idleHook[k]*=.55;
   drawMesh(p,portCraneHook,idleHook);
  }if(active&&j.cargoKg>0){const cage=transform(...end,0,phase>.76&&phase<.81?.65:0);for(const offset of [0,4,8]){const length=Math.hypot(cage[offset],cage[offset+1],cage[offset+2]);for(let k=0;k<3;k++)cage[offset+k]/=length;}drawMesh(p,equipment.pot,cage);if(phase>.2&&phase<.79)for(let i=0;i<12;i++)drawMesh(p,equipment.crab,multiply(cage,transform((i%4-1.5)*.35,-.4,(Math.floor(i/4)-1)*.4,i*2.1)));}}}}
 return {label:'3D · WEBGL2',setQuality(value){quality=Math.max(0,Math.min(2,Number(value)||0));revision++;},get quality(){return quality;},get quayReflectionActive(){return quayReady;},get deckReflectionActive(){return deckReflectionReady;},get revision(){return revision;},get dualCraneDiagnostics(){return dualCraneVisual?{
  parallel:dualCraneVisual.parallel,
  lower:{base:dualCraneVisual.lower.base,tip:dualCraneVisual.lower.tip,main:dualCraneVisual.lower.main},
  upper:{base:dualCraneVisual.upper.base,tip:dualCraneVisual.upper.tip,main:dualCraneVisual.upper.main,secondary:dualCraneVisual.upper.secondary,
   cage:!!(dualCraneVisual.upper.secondary&&dualCraneVisual.upper.pose?.visible),returning:dualCraneVisual.upper.returning}
 }:null;},get replacementPosition(){return replacementPosition;},get crewDiagnostics(){return {deckWater:{...deckWater},hullY:lastHullY,elapsed:crew.elapsed,cruise:crew.cruise,door:crew.door,members:crew.members.map(m=>({x:m.x,z:m.z,hidden:m.hidden,resting:m.resting,route:m.route.length,blocked:m.blocked,target:m.target}))};},get crewStatus(){return lastCrewState?.moored?(currentDesign?.bowDock?'Moored bow-in':'Moored alongside'):lastCrewState?.deckJob?.kind==='netSet'?'Setting salmon net':lastCrewState?.deckJob?.kind==='netHaul'?'Retrieving salmon net':lastCrewState?.deckJob?.kind==='unload'?(lastCrewState.deckJob.elapsed<lastCrewState.deckJob.approach?`${dockingStage(lastCrewState.deckJob.route||[],lastCrewState.deckJob.elapsed)} · ${Math.ceil(lastCrewState.deckJob.duration-lastCrewState.deckJob.elapsed)} s`:'Harbor crane unloading the hold'):deckVisual?.stage||crew.label;},lightPositions(){
  if(!lightEnabled||daylight>.78)return [];
  return lampSpecs.flatMap(lamp=>{
   const at=worldPoint(currentBoat,lamp.origin),axis=worldVector(currentBoat,lamp.direction);
   const dot=at.reduce((n,x,k)=>n+(currentEye[k]-x)*axis[k],0);
   if(dot<=0)return [];
   const p=project(viewProjection,at,size.width,size.height),radius=Math.min(23,Math.max(3,8/zoom))*(1-daylight*.63)*lampProfile.glow;
   return [{...p,warm:true,radius}];
  });
 },setZoom(value){zoom=Math.max(.22,Math.min(MAX_CAMERA_ZOOM,value));},setTilt(value){cameraTilt=value;},seaPoint(x,y){
 const m=viewProjection,nx=2*x/size.width-1,ny=1-2*y/size.height;
 const a=m[0]-nx*m[3],b=m[8]-nx*m[11],c=nx*m[15]-m[12];
 const d=m[1]-ny*m[3],e=m[9]-ny*m[11],f=ny*m[15]-m[13],det=a*e-b*d;
 if(Math.abs(det)<1e-8)return null;
 const point={x:(c*e-b*f)/det,y:(a*f-c*d)/det};
 const depth=m[3]*point.x+m[11]*point.y+m[15];
 return depth>0&&depth<cameraFar?point:null;
 },project(x,y,z=0){return project(viewProjection,[x,z,y],size.width,size.height);},
 presentDeckMonitor(){return running&&cabinCapture?.present()||false;},
 get deckMonitorUnavailable(){return cabinCapture===false;},
 get bowImpact(){return bowImpactLevel?{serial:bowImpactSerial,strength:bowImpactLevel,weight:Math.min(1,Math.max(0,(currentDesign.length-24)/38))}:null;},
 draw(s,w,t,width,height,dpr,wake,marineLife,deckMonitor,deckView='deck'){if(!running)return;
  currentSea=w;const dt=Math.min(Math.max(0,t-lastTime),1.5);lastTime=t;damage=deckDamageMix(s);size={width,height};{const hour=s.lightHour??s.worldHour??s.hour;daylight=daylightAt(hour);atmosphere=atmosphereAt(hour);}lightEnabled=s.lights!==false;wakeCount=wake?.points.length||0;wakeTime=wake?.time||0;for(let i=0;i<wakeCount;i++){const point=wake.points[i];wakePositions.set([point.x,point.z,0,0],i*4);wakeInfo.set([Math.cos(point.heading),Math.sin(point.heading),point.energy,point.born],i*4);}const rw=Math.round(width*Math.min(dpr,1.25)),rh=Math.round(height*Math.min(dpr,1.25));if(canvas.width!==rw||canvas.height!==rh){canvas.width=rw;canvas.height=rh;}
  const tk=Math.floor(s.x/500)+'/'+Math.floor(s.y/500);if(tk!==terrainKey){terrainKey=tk;if(terrainLoader){const {x,y}=s;terrainLoader.load(x,y,true).then(data=>{if(!running||terrainKey!==tk)return;const next=mesh(data,11,4);if(terrain)destroyMesh(terrain);terrain=next;terrainModel=transform(x,0,y);revision++;});}}const stats=vesselStats(s);lampProfile=LIGHTING_PROFILES[Math.max(0,Math.min(5,stats.lightRank||0))];currentDesign=stats;prepareVoyageCast(s);const launcherStern=launcherAft(stats)&&potLauncherActive(s,stats),key=stats.id+'/'+!!stats.dualDeckCrane+'/'+launcherStern;if(vesselKey!==key){
   lampSpecs=workLights(stats);stacks=exhaustOutlets(stats);localLights.fill(0);
   for(const [i,lamp] of lampSpecs.entries())localLights.set([...lamp.origin,lamp.power,...lamp.direction,lamp.cone],i*8);
   destroyMesh(vessel);if(winterMeshes)for(const m of [...winterMeshes.snow,...winterMeshes.ice])destroyMesh(m);
   winterMeshes=null;winterSource=buildVessel(0,{...stats,launcherStern});vessel=mesh(winterSource,11,1);vesselKey=key;destroyMesh(washMesh);washMesh=mesh(buildDeckWash(stats,true));}
  winterVisible=winterDepositLevels(w,s.ice);
  if(!winterMeshes&&(winterVisible.ice||winterVisible.snow)){
   const deposits=buildVesselWinterMesh(winterSource,stats);
   winterMeshes={snow:deposits.snow.map(data=>mesh(data)),ice:deposits.ice.map(data=>mesh(data))};
  }
  const sample=(x,z)=>surfaceHeight(x,z,t,w.waves),targetPose=hullWaveTarget(s,stats,sample);
  const jumped=lastCrewState!==s||lastBowHull!==key||Math.hypot(s.x-lastBowX,s.y-lastBowZ)>Math.max(14,dt*32);
  lastBowX=s.x;lastBowZ=s.y;lastBowHull=key;
  if(jumped){buoyancy=createBuoyancy(targetPose.height,targetPose.pitch,targetPose.roll);fenderMotion=createFenderMotion();Object.assign(bowSensor,createBowImpact());bowSplash=0;bowWash=0;bowImpactLevel=0;}
  stepBuoyancy(buoyancy,targetPose,s.paused?0:dt,stats);if(stats.id==='nordvind')stepFenderMotion(fenderMotion,s.paused?0:dt,buoyancy.roll,buoyancy.pitch,w.waves,t);
  playerCasualty=hullCondition(s);
  const pose=hullListPose(buoyancy,playerCasualty,stats.beam);
  const model=transform(s.x,pose.height-.25,s.y,s.heading,pose.pitch,pose.roll);for(let k=0;k<3;k++){model[k]*=stats.length/24;model[4+k]*=1+(stats.length-24)*.012;model[8+k]*=stats.beam/7.6;}currentBoat=deckFrame(model,stats);currentHull=model;currentInverse=inverseTransform(model);
  const overtopping=[-1,1].map(side=>{
   let maximum=0;
   for(const station of [-10,-6,-2]){
    const x=workX(stats,station)*deckSign(stats),z=side*(hullWidthAt(x,stats)-.08);
    const [ex,ey,ez]=worldPoint(model,[x,2.25,z]);
    maximum=Math.max(maximum,surfaceHeight(ex,ez,t,w.waves)-ey);
   }
   return maximum;
  });
  const wetStep=s.paused?0:dt;
  const bowWidth=hullWidthAt(10.5,stats),bowFreeboard=1.65+(vesselExterior(stats)?.bow||0)*.62;
  let wetBow=-Infinity,slap=-Infinity;
  for(const z of [-bowWidth*.52,bowWidth*.52]){
   const [x,y,zWorld]=worldPoint(model,[10.7,bowFreeboard,z]),sea=sample(x,zWorld);
   wetBow=Math.max(wetBow,sea-y);slap=Math.max(slap,sea-y+(bowFreeboard-.72)*(1+(stats.length-24)*.012));
  }
  const seaState=Math.min(1,Math.max(0,(w.waves-2.8)/5));
  const bowHit=stepBowImpact(bowSensor,slap,wetStep,s.moored?0:seaState,Math.min(1,Math.max(0,s.speed)/5));
  if(bowHit>.12){bowImpactSerial++;bowImpactLevel=bowHit;}
  bowSplash=Math.max(bowSplash,bowHit);
  const freshWash=s.moored?0:Math.min(.10,Math.max(0,wetBow)*.048+bowHit*.079);
  bowWash=Math.max(freshWash,bowWash*Math.exp(-wetStep*1.25));
  stepDeckWater(deckWater,...overtopping,s.paused?0:dt);
  currentWaves=w.waves;crewPitch=buoyancy.pitch;crewRoll=pose.roll;lastHullY=pose.height;
  launcherVisual=potLauncherActive(s,stats)?potLauncherVisualPose(s.deckJob,s,stats,potLauncherSide(stats)):null;
  deckVisual=s.deckJob?.launcher?launcherVisual?.pot:deckWorkPose(s.deckJob,s);
  stringFeed=longwakeFeedPose(s,stats);
  if(deckVisual){
   deckVisual.job=s.deckJob;
   const q=deckVisual.sequence,suspended=deckVisual.visible&&!deckVisual.inWorkingWell&&!deckVisual.suppressSway&&deckVisual.position[1]>2.5;
   if(suspended){
    const sway=Math.sin(t*2.35)*(.06+Math.min(.34,w.waves*.030))+Math.sin(t*1.1)*crewRoll*.9;
    const clearance=s.deckJob.kind==='haul'?Math.max(0,Math.min(1,(1-q)*25,(q-.075)*10)):Math.max(0,Math.min(1,q*7,(.88-q)*6));
    deckVisual.position[2]+=sway*clearance;
    deckVisual.tilt=sway*clearance*.54;
   }
  }
  if(lastCrewState!==s)lastDualSetSide=1;
  dualCraneVisual=dualCranePose(s,stats,deckVisual||towedNetPose(s,stats)||diverVisual?.crane,lastDualSetSide);
  if(dualCraneVisual)lastDualSetSide=dualCraneVisual.setSide;
  if(lastCrewState!==s){crew=createCrew();lastCrewState=s;deckCamSide=0;haulerAngles=[0,0];particles.length=0;craneFault=false;drainDebt=0;smokeDebt=0;}
  winchMotion=haulerMotion(s.deckJob,s.systemDamage?.winch?.stage);
  if(!s.paused&&winchMotion.rate)for(const at of lineHaulerMounts(stats))if(haulerAtWork(stats,s.deckJob,at))haulerAngles[+(at[2]>=0)]+=dt*winchMotion.rate;
  const aim=s.deckJob&&['deploy','haul'].includes(s.deckJob.kind)&&stats.hauler!=='stern'&&stats.hauler!=='bow'&&!isDeepwell(stats)?workingCraneSide(stats.hauler,s.deckJob.side):0;
  deckCamSide+=(aim-deckCamSide)*(1-Math.exp(-dt*5));
  const workOptions={design:stats,deck:s.deck,operation:s.deckJob};if(s.activity&&s.activity.id!==crew.lastActivity){commandCrew(crew,s.activity.kind,workOptions);crew.lastActivity=s.activity.id;}const operation=s.deckJob?.kind==='deice'&&Math.abs(s.speed)>.01?null:s.deckJob;workOptions.operation=operation;const crewKind=s.incident||operation?.kind==='damageRepair'?'repair':operation?.kind;if(crewKind&&(crew.job?.kind!==crewKind||crew.job?.operation!==operation))commandCrew(crew,crewKind,workOptions);stepCrew(crew,s.paused?0:dt,w.waves,{speed:s.speed,pace:stats.work,winchStage:s.systemDamage?.winch?.stage,...workOptions});

  if(s.harborVoyage?.kind==='documentary'&&!s.harborVoyage.result)
   cameraVisual=cameraOperatorPose(cameraMotion,t,s.paused?0:dt,stats,s.deck,crew.members,s.deckJob);
  if(s.overboard?.phase==='flight'){
   const hook=multiply(currentBoat,transform(-4,1.8,0));
   replacementPosition=replacementPose(s.overboard,s,{x:hook[12],y:hook[14],height:hook[13]});
  }else replacementPosition=null;
  const rescueView=replacementPosition&&replacementCamera(s,replacementPosition,zoom,width/height);
  const fit=rescueView?.fit??zoom,viewScale=width<760?1.2:1;
  const review=reviewCamera?.(s);
  const auction=s.harborVoyage?.kind==='auction'&&!s.harborVoyage.result?s.harborVoyage.market:null;
  const showAuction=auction&&Math.hypot(s.x-auction.x,s.y-auction.y)<105;
  const auctionTarget=showAuction?[s.x*.38+auction.x*.62,6,s.y*.38+auction.y*.62]:null;
  const yaw=auction?.heading||0,auctionZoom=Math.min(1.65,Math.max(.82,zoom));
  const auctionEye=auctionTarget&&[auctionTarget[0]+(Math.cos(yaw)*46-Math.sin(yaw)*138)*auctionZoom,102*auctionZoom,
   auctionTarget[2]+(Math.sin(yaw)*46+Math.cos(yaw)*138)*auctionZoom];
  const target=review?.target??rescueView?.target??auctionTarget??[s.x,1.8,s.y];
  const eye=currentEye=review?.eye??auctionEye??[target[0]+36*fit*viewScale,62*fit*cameraTilt+target[1]-1.8,target[2]+62*fit*viewScale];
  cameraFar=Math.max(1500,fit*300);
  const projection=perspective(Math.PI/4,width/height,.3,cameraFar);
  viewProjection=multiply(projection,lookAt(eye,target));
  prepareFleet(s,w,t,dt);prepareOpg(s,w,t,dt);cruises?.prepare(s,w,t,dt);
  dockhand=preview?null:dutchDockhandPose(s);
  exhaustFleet=nearbyFleet.filter(v=>v.visible&&v.entry.stacks.length&&(!v.reveal||v.reveal.hull>.08))
   .map(v=>({boat:v.boat,entry:v.entry,deckFrame:v.deckFrame,distance:v.range,engine:v.boat.rival?.9:deckDamageMix(v.boat).engine}))
   .filter(v=>v.distance<(v.boat.rival?750:155)).sort((a,b)=>Number(!!b.boat.rival)-Number(!!a.boat.rival)||a.distance-b.distance).slice(0,3);
  auctionLights.fill(0);
  const litAuction=s.harborVoyage?.kind==='auction'&&!s.harborVoyage.result?s.harborVoyage.market:s.auctionSight;
  lightAuction=!!(litAuction&&Math.hypot(s.x-litAuction.x,s.y-litAuction.y)<240);
  if(lightAuction){
   const yaw=litAuction.heading||0,bob=surfaceHeight(litAuction.x,litAuction.y,t,w.waves)*.14;
   const lampFrame=transform(litAuction.x,bob,litAuction.y,yaw);
   const length=litAuction.length||190,beam=litAuction.beam||32;
   const dx=(litAuction.approach?.x??litAuction.x)-litAuction.x,dz=(litAuction.approach?.y??litAuction.y)-litAuction.y;
   const side=dx*-Math.sin(yaw)+dz*Math.cos(yaw)<0?-1:1;
   for(const [i,p] of HIGHWATER_WORK_LIGHTS.slice(0,6).entries()){
    const [x,y,z]=worldPoint(lampFrame,[p.x*length/190,p.y,p.z*side*beam/32]);
    auctionLights.set([x,z,y,yaw+side*Math.PI/2],i*4);
   }
  }
  remoteLights.fill(0);
  if(daylight<.65||seaFogStrength(w)>.1){
   const nearbyLights=nearbyFleet.filter(v=>v.visible&&v.boat.lights!==false&&(v.reveal?v.reveal.lamps>.01:daylight<.65));
   nearbyLights.sort((a,b)=>Math.hypot(a.boat.x-s.x,a.boat.y-s.y)-Math.hypot(b.boat.x-s.x,b.boat.y-s.y));
   for(let i=0;i<Math.min(4,nearbyLights.length);i++){
    const {deckFrame:frame,stats:design,reveal}=nearbyLights[i],lamp=workLights(design)[0];
    const at=worldPoint(frame,lamp.origin),axis=worldVector(frame,lamp.direction);
    const profile=LIGHTING_PROFILES[design.lightRank||0];
    remoteLights.set([...at,profile.intensity*(reveal?.lamps??1),...axis,profile.range],i*8);
   }
  }

  const iceField=iceInstances(s,t,w);
  const light=multiply(ortho(-75,75,-75,75,1,260),lookAt([s.x+atmosphere[0]*130,Math.max(.12,atmosphere[1])*130,s.y+atmosphere[2]*130],[s.x,0,s.y]));
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFrame);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);gl.useProgram(depth.p);depth.view=light;depth.light=light;matrix(depth.u.uLightVP,light);drawMesh(depth,harbor,identity());drawAuthoredSites(depth,s);drawSeason(depth,s,t);if(terrain)drawMesh(depth,terrain,terrainModel);drawHarborCrane(depth,s);harborPeople(depth,s,t);drawDockhand(depth,t,model);drawFleet(depth,w,t);drawSeaIce(depth,iceField);drawMesh(depth,vessel,model);drawVesselWinter(depth,model);drawRack(depth,currentBoat,stringFeed?.deck??s.deck,stats);drawCrew(depth,currentBoat,w);drawEquipment(depth,currentBoat);fittings(depth,model,s,w,t);drawNets(depth,s,t,w);
  gl.disable(gl.POLYGON_OFFSET_FILL);resizeReflection(rw,rh);const reflectionEye=[eye[0],-eye[1],eye[2]],reflectionVP=multiply(projection,lookAt(reflectionEye,[target[0],-target[1],target[2]],[0,-1,0]));
  gl.bindFramebuffer(gl.FRAMEBUFFER,reflectionFrame);gl.viewport(0,0,reflectionWidth,reflectionHeight);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadowTexture);marineMaterials.bind();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,emptyReflection);gl.activeTexture(gl.TEXTURE0);uniforms(solid,s,w,t,reflectionEye,reflectionVP,light);gl.uniform1f(solid.u.uReflectionPass,1);gl.uniform1f(solid.u.uPlanarHeight,0);gl.uniform1f(solid.u.uQuayReflectionReady,0);gl.uniform1f(solid.u.uDeckReflectionReady,0);gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,emptyReflection);gl.activeTexture(gl.TEXTURE0);drawMesh(solid,harbor,identity());drawAuthoredSites(solid,s);drawSeason(solid,s,t);if(terrain)drawMesh(solid,terrain,terrainModel);drawHarborCrane(solid,s);harborPeople(solid,s,t);drawDockhand(solid,t,model);drawFleet(solid,w,t);drawSeaIce(solid,iceField);drawIcedVessel(solid,model,s,stats);drawCrew(solid,currentBoat,w);drawVoyageCast(solid,currentBoat,s,w,t);drawReplacement(solid,t);drawTow(solid,s,w,t,model);gl.uniform1f(solid.u.uVesselIce,s.ice||0);drawEquipment(solid,currentBoat);gl.uniform1f(solid.u.uVesselIce,0);fittings(solid,model,s,w,t);drawNets(solid,s,t,w);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,reflectionTexture);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);
  quayReady=false;deckReflectionReady=false;marineMaterials.bind();
  if(quality>1&&w.rain>.18&&Math.hypot(s.x-QUAY.x,s.y-QUAY.y)<650&&eye[1]>QUAY.deck+.5){
   quayAllocated=resizeQuay(rw,rh);
   if(quayAllocated){
    const h=QUAY.deck,mirrorEye=[eye[0],2*h-eye[1],eye[2]];
    quayVP=multiply(projection,lookAt(mirrorEye,[target[0],2*h-target[1],target[2]],[0,-1,0]));
    gl.bindFramebuffer(gl.FRAMEBUFFER,quayFrame);gl.viewport(0,0,quayWidth,quayHeight);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    // Never sample the attached target while writing it.
    gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,reflectionTexture);gl.activeTexture(gl.TEXTURE0);
    uniforms(solid,s,w,t,mirrorEye,quayVP,light);gl.uniform1f(solid.u.uReflectionPass,1);gl.uniform1f(solid.u.uPlanarHeight,h);gl.uniform4f(solid.u.uReflectionPlane,0,1,0,-h);
    drawMesh(solid,harbor,identity());drawAuthoredSites(solid,s);drawSeason(solid,s,t);drawHarborCrane(solid,s);drawDockhand(solid,t,model);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);quayReady=true;
   }
  }
  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,quayReady?quayTexture:emptyReflection);gl.activeTexture(gl.TEXTURE0);
  if(quality>1&&w.rain>.28&&zoom<1.05&&deckMirror.resize(rw,rh)){
   const raw=worldVector(model,[0,1,0]),len=Math.hypot(...raw),n=raw.map(x=>x/len),origin=worldPoint(model,[0,1.74,0]);
   const plane=[...n,-n.reduce((sum,v,i)=>sum+v*origin[i],0)];
   if(n.reduce((sum,v,i)=>sum+v*eye[i],plane[3])>.25){
    const deckEye=planarMirror(eye,plane),deckTarget=planarMirror(target,plane),up=planarDirection([0,1,0],plane);
    deckReflectionVP=multiply(projection,lookAt(deckEye,deckTarget,up));
    gl.bindFramebuffer(gl.FRAMEBUFFER,deckMirror.frame);gl.viewport(0,0,deckMirror.width,deckMirror.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,emptyReflection);gl.activeTexture(gl.TEXTURE0);
    uniforms(solid,s,w,t,deckEye,deckReflectionVP,light);gl.uniform1f(solid.u.uReflectionPass,1);gl.uniform4fv(solid.u.uReflectionPlane,plane);
    drawIcedVessel(solid,model,s,stats);drawCrew(solid,currentBoat,w);drawVoyageCast(solid,currentBoat,s,w,t);drawEquipment(solid,currentBoat);fittings(solid,model,s,w,t);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);deckReflectionReady=true;
   }
  }
  gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,deckReflectionReady?deckMirror.texture:emptyReflection);gl.activeTexture(gl.TEXTURE0);

  const seaX=Math.floor(s.x/20)*20,seaY=Math.floor(s.y/20)*20,seaOrigin=transform(seaX,0,seaY);
  const spectrum=directionalSpectrum(w),phases=spectrum.map((wave,i)=>(seaX*wave.kx+seaY*wave.kz-t*wave.omega+(w.wavePhases?.[i]||0))%(2*Math.PI));
  const nextFoamKey=[t,w.waves,s.x,s.y,wake?.time,wake?.points.length].join('/');if(nextFoamKey!==foamKey){const data=buildFoam(wake,s,w,t);foamMesh.count=data.length/11;gl.bindBuffer(gl.ARRAY_BUFFER,foamMesh.buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);foamKey=nextFoamKey;}
  let count=0;const particleSteps=Math.max(1,Math.ceil(dt/.05));for(let i=0;i<particleSteps;i++)count=updateParticles(s,w,t-dt+dt*(i+1)/particleSteps,s.paused?0:dt/particleSteps);if(marineLife?.blow>0){
   const {x,y,heading,blow}=marineLife,originX=x+Math.cos(heading)*3.2,originY=y+Math.sin(heading)*3.2;
   const level=surfaceHeight(originX,originY,t,w.waves);
   for(let i=0;i<72&&count<1200;i++){
    const u=i/71,angle=i*2.39996,r=(.15+u*.95)*blow;
    particleData.set([originX+Math.cos(angle)*r+u*blow*.6,level+.20+u*3.4*blow,originY+Math.sin(angle)*r,.76*blow*(1-u*.62),2.6+u*3.5,0],count++*6);
   }
  }
  const foundBuoy=spottedSeaBuoy(s),seaFind=foundBuoy&&!(s.deckJob?.seaFind&&deckVisual?.progress>.12)?foundBuoy:null;
  const findReveal=seaFind&&buoyReveal(Math.hypot(seaFind.x-s.x,seaFind.y-s.y),w);
  if(findReveal?.flash>0&&seaFindFlashes(t)&&count<1200){
   const {x,y}=seaFind,beaconY=surfaceHeight(x,y,t,w.waves)+2.25;
   particleData.set([x,beaconY,y,findReveal.flash,1,6],count++*6);
  }
  if(count){gl.bindBuffer(gl.ARRAY_BUFFER,particleBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,particleData.subarray(0,count*6));}
  function renderColor(viewEye,vp,targetFrame,viewWidth,viewHeight,pixelRatio){
   gl.enable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,targetFrame);gl.viewport(0,0,viewWidth,viewHeight);
   gl.clearColor(.12,.2,.25,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadowTexture);
  uniforms(ocean,s,w,0,viewEye,multiply(vp,seaOrigin),multiply(light,seaOrigin));
  gl.uniform1fv(ocean.u['uWavePhase[0]'],phases);gl.uniform1fv(ocean.u['uSwellWeight[0]'],spectrum.map(wave=>wave.w));
  gl.uniform1f(ocean.u.uDetailTime,t);
  const slick=s.dieselSlick;gl.uniform4f(ocean.u.uDieselSlick,slick?.x||0,slick?.y||0,slick?.remaining||0,0);
  gl.uniform1i(ocean.u.uReflection,1);matrix(ocean.u.uReflectionVP,multiply(reflectionVP,seaOrigin));
  gl.uniform2f(ocean.u.uCenter,seaX,seaY);gl.uniform3f(ocean.u.uHullOffset,s.x-seaX,currentBoat[13],s.y-seaY);gl.bindVertexArray(water.vao);gl.drawArrays(gl.TRIANGLES,0,water.count);
  uniforms(solid,s,w,t,viewEye,vp,light);if(targetFrame){gl.uniform1f(solid.u.uQuayReflectionReady,0);gl.uniform1f(solid.u.uDeckReflectionReady,0);}drawMesh(solid,harbor,identity());drawAuthoredSites(solid,s);drawSeason(solid,s,t);if(terrain)drawMesh(solid,terrain,terrainModel);drawHarborCrane(solid,s);harborPeople(solid,s,t);drawDockhand(solid,t,model);drawFleet(solid,w,t);drawSeaIce(solid,iceField);gl.uniform1f(solid.u.uDeckReflectionReady,deckReflectionReady&&!targetFrame?1:0);drawIcedVessel(solid,model,s,stats);gl.uniform1f(solid.u.uDeckReflectionReady,0);drawCrew(solid,currentBoat,w);drawVoyageCast(solid,currentBoat,s,w,t);drawReplacement(solid,t);drawTow(solid,s,w,t,model);gl.uniform1f(solid.u.uVesselIce,s.ice||0);drawEquipment(solid,currentBoat);gl.uniform1f(solid.u.uVesselIce,0);fittings(solid,model,s,w,t);drawNets(solid,s,t,w);drawWildlife(solid,marineLife,w,t);if(seaFind)drawPotBuoy(solid,seaFindBuoy,{...seaFind,id:0,seaFind:true},w,t,findReveal);for(const p of longwakeBuoys(s.pots))if((!p.drift||p.drift.found)&&!(s.deckJob?.kind==='haul'&&s.deckJob.potId===p.id&&deckVisual.progress>(s.deckJob.grapple ? .12 : .2)))drawPotBuoy(solid,buoy,p,w,t);
  // The perspective VP's first two rows are the scaled camera basis.
  // The fourth row supplies the forward unit vector without subtracting large world coordinates.
  const right2=vp[0]**2+vp[4]**2+vp[8]**2,up2=vp[1]**2+vp[5]**2+vp[9]**2;
  gl.useProgram(sky.p);
  gl.uniform3f(sky.u.uSkyRight,vp[0]/right2,vp[4]/right2,vp[8]/right2);
  gl.uniform3f(sky.u.uSkyUp,vp[1]/up2,vp[5]/up2,vp[9]/up2);
  gl.uniform3f(sky.u.uSkyForward,vp[3],vp[7],vp[11]);
  gl.uniform4fv(sky.u.uAtmosphere,atmosphere);gl.uniform1f(sky.u.uDaylight,daylight);
  gl.uniform1f(sky.u.uDetailTime,t);gl.uniform1f(sky.u.uSeaFog,seaFogStrength(w));gl.uniform4f(sky.u.uWeather,w.waves,w.fog,w.rain,w.front);
  gl.bindVertexArray(null);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);
  if(deckWater.port+deckWater.starboard+bowWash>.001||w.rain>.06){uniforms(washProgram,s,w,t,viewEye,vp,light);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);drawMesh(washProgram,washMesh,model);gl.depthMask(true);gl.disable(gl.BLEND);}
  if(foamMesh.count){uniforms(foam,s,w,t,viewEye,vp,light);modelMatrices(foam,identity());gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.bindVertexArray(foamMesh.vao);gl.drawArrays(gl.TRIANGLES,0,foamMesh.count);gl.depthMask(true);gl.disable(gl.BLEND);}
  if(count){uniforms(spray,s,w,t,viewEye,vp,light);gl.uniform1f(spray.u.uPixelRatio,pixelRatio);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.bindVertexArray(particleVAO);gl.drawArrays(gl.POINTS,0,count);gl.depthMask(true);gl.disable(gl.BLEND);}
  }
  renderColor(eye,viewProjection,null,rw,rh,dpr);
  antialias(rw,rh);cinema(rw,rh,daylight,w.rain,quality);
  if(deckMonitor){
   cabinCapture??=createDeckCapture(gl,deckMonitor)||false;
   if(cabinCapture&&!cabinCapture.busy){
    const cabin=deckMonitorCamera(currentBoat,stats,deckCamSide,deckView,model);
    renderColor(cabin.eye,cabin.vp,cabinCapture.frame,DECK_MONITOR_WIDTH,DECK_MONITOR_HEIGHT,1);
    cabinCapture.submit();return true;
   }
  }
  return false;
 },get running(){return running;}};
}

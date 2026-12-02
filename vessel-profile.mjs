const palette=[[.68,.7,.64],[.68,.69,.61],[.25,.32,.35],[.46,.21,.17],[.34,.4,.36],[.68,.62,.48],[.26,.31,.33],[.49,.52,.48],[.7,.72,.69],[.2,.29,.34],[.52,.57,.55]];
export const deckSign=design=>design?.deckSign===-1?-1:1;
const offshoreProfiles=[
 // Bow rise, stern rise, bridge height, glazing rake, topside and trim.
 [.18,.08,.91,.86,[.66,.65,.57],[.23,.34,.33]], // Ridge coastal
 [1.12,.52,1.06,.55,[.16,.24,.34],[.64,.64,.52]], // Kodiak heavy crabber
 [.76,.38,1.10,.42,[.32,.18,.15],[.70,.58,.42]], // Twin dual working sides
 [.91,.28,1.12,.68,[.16,.23,.25],[.55,.42,.18]], // Stern ramp
 [.37,.18,.92,1.02,[.53,.56,.51],[.21,.42,.47]], // Sockeye seiner
 [.97,.50,1.16,.70,[.18,.32,.42],[.67,.67,.56]], // Frontier multi-fishery
 [1.40,.72,1.11,.40,[.21,.29,.38],[.64,.68,.66]], // Icebound
 [.48,.13,.86,1.15,[.28,.38,.36],[.70,.68,.53]], // Swift low bridge
 [1.48,.83,1.25,.60,[.16,.23,.30],[.58,.59,.48]], // Atlas factory crabber
 [1.30,.61,1.19,.72,[.19,.31,.40],[.64,.41,.24]], // Oceanic
 [1.82,.49,1.18,.46,[.065,.20,.24],[.22,.35,.35]], // Classical Guppy
 [1.46,.66,1.37,.23,[.045,.24,.69],[.83,.88,.89]], // Queen Blue
 [2.12,1.85,1.32,.58,[.25,.32,.32],[.70,.40,.22]], // Highwater
];
export function vesselExterior(design={}){
 const family=Number(/^boat-(\d+)-/.exec(design.id||'')?.[1]||0);
 const profile=fishingHullProfile(design);
 if(profile)return {family,bow:0,stern:0,bridge:1,rake:.52,hull:profile.hull,trim:profile.trim,electric:design.powertrain==='electric'};
 if(!family)return null;
 const electric=design.powertrain==='electric';
 const [bow,stern,bridge,rake,hull,trim]=electric
  ?[1.65,.74,1.05,1.08,[.53,.57,.58],[.71,.73,.70]]
  :offshoreProfiles[family-1]||offshoreProfiles[0];
 return {family,bow,stern,bridge,rake,hull:design.rival?[.041,.046,.054]:hull,trim:design.rival?[.14,.11,.09]:trim,electric};
}
export const hullPaint=design=>design?.rival?[.19,.18,.16]:design?.powertrain==='electric'?[.62,.67,.66]:/^boat-1[12]-/.test(design?.id||'')?[.80,.79,.71]:palette[Number(/^boat-(\d+)/.exec(design?.id||'')?.[1]||0)%palette.length];
export function deckFrame(matrix,design){if(deckSign(design)>0)return matrix;const out=new Float64Array(matrix);for(let i=0;i<4;i++)out[i]*=-1;return out;}

export const workX=(design,x)=>design.forwardWork?-8-x:x;

export const HIGHWATER_SEARCHLIGHT=[6.35,7.42,0];

// Profiles are expressed in the common 24 × 7.6 m model space. They drive the
// hull skin, rail envelope, cabin, deck camera, lights, smoke and crew door.
const fishingHulls={
 catamaran:{
  stations:[[-12,2.93],[-10.5,3.54],[-5,3.78],[3.5,3.78],[8.6,3.46],[10.7,3.12],[12.2,2.70]],
  cabin:[.23,5.55,0,2.42,3.77,5.10,1.65], camera:[[-.54,4.96,-.24],[-6.3,1.83,-.02]],
  hull:[.12,.28,.31],trim:[.74,.61,.32],house:[.71,.76,.72],deck:[.27,.33,.31],bottom:[.21,.086,.061],mast:2.72,
 },
 barge:{
  stations:[[-12,2.91],[-10.7,3.61],[-7.6,3.76],[7.8,3.76],[10.7,3.61],[12.2,2.92]],
  cabin:[.23,4.49,0,2.13,3.65,4.78,1.58],camera:[[-.56,4.61,.12],[-5.7,1.85,.02]],
  hull:[.42,.25,.124],trim:[.60,.56,.45],house:[.72,.71,.64],deck:[.34,.33,.273],bottom:[.212,.09,.05],mast:2.14,
 },
 island:{
  stations:[[-12,3.00],[-10.3,3.67],[-4.7,3.77],[4.3,3.76],[8.3,3.54],[11.1,2.63],[12.2,1.43]],
  cabin:[.23,4.65,2.28,1.23,4.53,5.96,2.28],camera:[[-.67,5.57,1.58],[-5.6,1.8,-.52]],
  hull:[.21,.255,.267],trim:[.60,.37,.242],house:[.63,.67,.67],deck:[.294,.317,.302],bottom:[.173,.073,.058],mast:3.30,
 },
 landing:{
  stations:[[-12,2.86],[-10.7,3.46],[-6.2,3.66],[3.7,3.66],[7.9,3.44],[10.5,3.23],[12.2,2.82]],
  cabin:[.23,4.44,0,2.16,4.02,5.27,1.56],camera:[[-.58,5.1,.23],[-5.9,1.77,.02]],
  hull:[.25,.33,.28],trim:[.78,.57,.29],house:[.66,.72,.68],deck:[.301,.334,.291],bottom:[.21,.091,.064],mast:2.46,
 },
 stormbreaker:{
  stations:[[-12,2.95],[-10,3.55],[-5,3.74],[4,3.75],[8.65,3.28],[10.9,1.96],[12.2,.23]],
  cabin:[.35,6.65,0,2.65,6.15,7.53,1.61],camera:[[-.65,6.62,-.42],[-6.3,1.75,0]],
  hull:[.52,.083,.061],trim:[.85,.64,.59],house:[.80,.82,.77],deck:[.31,.32,.28],bottom:[.22,.067,.053],mast:3.26
 },
 ironline:{
  stations:[[-12,2.82],[-10.6,3.32],[-7.5,3.68],[7.5,3.68],[10.6,3.32],[12.2,2.72]],
  cabin:[.35,5.75,0,2.08,4.76,6.02,1.45],camera:[[-.71,5.52,-.30],[-6.6,2.30,-.2]],
  hull:[.071,.258,.21],trim:[.65,.53,.27],house:[.71,.71,.60],deck:[.28,.30,.264],bottom:[.156,.063,.045],mast:2.08
 },
 deepwell:{
  stations:[[-12,3.1],[-10.5,3.58],[-6,3.81],[3,3.81],[7.8,3.38],[10.8,2.19],[12.2,.66]],
  cabin:[.48,5.95,0,2.06,4.38,5.61,1.45],camera:[[-.71,5.14,.36],[-6.10,.72,0]],
  hull:[.57,.246,.12],trim:[.68,.56,.27],house:[.80,.78,.70],deck:[.31,.31,.272],bottom:[.234,.091,.063],mast:2.62
 },
 harborhand:{
  stations:[[-12,3.05],[-10.6,3.65],[-7,3.80],[5,3.82],[8.9,3.12],[10.8,1.82],[12.2,.50]],
  cabin:[.72,6.02,.52,1.97,4.68,6.05,1.78],camera:[[-.66,5.33,1.18],[-6.1,1.81,1.58]],
  hull:[.153,.183,.196],trim:[.72,.47,.12],house:[.64,.52,.32],deck:[.272,.29,.26],bottom:[.17,.071,.06],mast:2.43
 },
 stillwater:{
  stations:[[-12,3.36],[-10.5,3.66],[-4.8,3.82],[4.4,3.75],[8.25,3.12],[10.55,1.82],[12.2,.13]],
  cabin:[.50,5.22,0,2.58,5.68,6.91,1.48],camera:[[-.51,6.08,-.24],[-6.8,1.65,0]],
  hull:[.095,.272,.296],trim:[.54,.56,.49],house:[.58,.65,.63],deck:[.265,.33,.31],bottom:[.173,.073,.059],mast:2.25
 },
 fullcircle:{
  stations:[[-12,2.95],[-10,3.55],[-5,3.72],[5,3.72],[8,3.45],[10,2.68],[12.2,.18]],
  cabin:[6.05,11.78,0,3.12,3.98,5.29,.82],camera:[[5.41,4.62,-.39],[-2.25,2.73,0]],
  hull:[.089,.181,.279],trim:[.75,.303,.088],house:[.70,.71,.65],deck:[.254,.304,.294],bottom:[.227,.089,.054],mast:2.0
 },
 skybridge:{
  stations:[[-12,2.95],[-10.6,3.54],[-5,3.76],[4.4,3.70],[8.6,3.24],[11.1,1.93],[12.2,.50]],
  cabin:[-11.02,-7.72,0,3.05,7.36,8.52,2.54],floor:5.54,camera:[[-7.54,8.06,.40],[.4,1.70,0]],
  hull:[.095,.215,.265],trim:[.77,.49,.19],house:[.75,.78,.72],deck:[.27,.31,.29],bottom:[.23,.084,.057],mast:1.75
 },
 nightglass:{
  stations:[[-12,2.52],[-10.6,3.16],[-6,3.60],[4.8,3.58],[7.8,3.42],[9.86,2.86],[11.28,1.51],[12.2,.19]],
  cabin:[-11.48,-7.42,0,2.20,4.92,6.11,1.30],floor:3.72,camera:[[5.04,4.78,-1.62],[8.95,2.01,.60]],
  hull:[.066,.099,.131],trim:[.11,.48,.56],house:[.105,.147,.179],deck:[.31,.375,.385],bottom:[.071,.080,.094],mast:1.04
 },
 longwake:{
  stations:[[-12,2.50],[-10.6,2.83],[-7.4,2.93],[4.4,2.94],[8.6,2.43],[11.18,1.42],[12.2,.28]],
  cabin:[.62,6.12,0,1.92,4.14,5.25,1.28],camera:[[-.28,5.62,.09],[-10.6,2.10,0]],
  hull:[.16,.27,.25],trim:[.74,.56,.27],house:[.74,.74,.66],deck:[.31,.33,.31],bottom:[.23,.085,.06],mast:1.55
 },
 splitbow:{
  stations:[[-12,1.56],[-11.2,2.50],[-9.8,3.16],[-6.3,3.64],[-2,3.80],[2.5,3.78],[5.3,3.62],[7.6,3.42],[9.8,2.97],[11.3,2.22],[12.2,1.56]],
  cabin:[.52,4.76,2.39,1.04,3.96,5.25,2.32],camera:[[5.07,5.27,2.36],[9.32,2.22,.13]],
  hull:[.40,.46,.48],trim:[.54,.22,.115],house:[.69,.71,.67],deck:[.33,.365,.36],bottom:[.16,.19,.20],mast:1.55
 },
};
export const FISHING_HULL_STYLES=['catamaran','barge','island','landing'];
export const OFFSHORE_HULL_STYLES=Object.keys(fishingHulls).slice(4);
export const isSplitBow=design=>design?.hullStyle==='splitbow';
export const SPLIT_BOW={opening:[7.65,12.2,1.12],dropX:9.78,hatch:{x:5.74,z:-.63},
 pivot:[6.91,4.30,1.94],control:[6.20,2.85,2.16],winch:[7.11,2.57,-1.47]};
export const isLongwake=design=>design?.hullStyle==='longwake';
export const LONGWAKE_GEAR={pivot:[-8.99,4.9,1.89],control:[-8.27,2.85,1.89],roller:[-11.90,1.96,0]};
export const isSkybridge=design=>design?.hullStyle==='skybridge';
export const SKYBRIDGE_TOWERS={aft:-10.78,fore:-8.00,z:2.55,halfWidth:.57};
export const SKYBRIDGE_FEED={aft:-10.42,fore:-6.66,z:-.49,y:2.34};
export const SKYBRIDGE_BAY={doorX:-9.80,doorBottom:1.75,doorHeight:1.08,doorTravel:1.04,halfWidth:.46};
export const isNightglass=design=>design?.hullStyle==='nightglass';
export const NIGHTGLASS_WORK={start:5.35,doorZ:1.20};
export const NIGHTGLASS_LIFT={x:6.64,z:-1.07,halfX:.73,halfZ:.79,top:1.7,bottom:.02};
export const NIGHTGLASS_HATCH={x:8.61,z:-.88};
export const NIGHTGLASS_CRANE={pivot:[7.16,4.17,2.11],control:[6.72,2.85,1.80],drop:[8.28,0,4.83],winch:[8.38,2.65,2.76]};
export const waterOpening=design=>isSplitBow(design)?SPLIT_BOW.opening:design?.hullStyle==='deepwell'?[-7.5,-4.7,1.1]:design?.hullStyle==='stillwater'?[-12,-8.60,1.42]:null;
// Shared 3D obstacles keep rack layout, crew routes and mesh placement aligned.
export const offshoreFittings=design=>({
 deepwell:[{x:-9.75,z:-2.27,l:2.55,w:1.75,h:3.52}],
 harborhand:[{x:-8.98,z:-1.64,l:3.42,w:2.65,h:2.84},{x:-5.04,z:-1.68,l:3.14,w:2.56,h:2.52}],
}[design?.hullStyle]||[]);
const fittedHulls=Object.fromEntries(Object.entries(fishingHulls).map(([hullStyle,model])=>{
 const [aft,bow,z,halfWidth,sill,roof,doorZ]=model.cabin,[eye,target]=model.camera;
 const sky=hullStyle==='skybridge',door=hullStyle==='nightglass'?{x:NIGHTGLASS_WORK.start-.65,z:NIGHTGLASS_WORK.doorZ,face:NIGHTGLASS_WORK.start,direction:-1}:sky?{x:SKYBRIDGE_TOWERS.fore-.73,z:SKYBRIDGE_TOWERS.z,face:SKYBRIDGE_TOWERS.fore,direction:-1}:{x:aft+.78,z:doorZ};
 const exhausts=(hullStyle==='barge'?[z-.91]:(hullStyle==='island'||hullStyle==='splitbow')?[z+.50]:[z-.87,z+.87])
  .map((lateral,i)=>[aft+1.49+i*.20,roof+(hullStyle==='island'?1.68:1.04),lateral]);
 return [hullStyle,{...model,hullStyle,cabin:{aft,bow,z,halfWidth,sill,roof,doorZ,floor:model.floor??1.7},camera:{eye,target},door,exhausts:hullStyle==='nightglass'?[-1,1].map(side=>[-10.56,6.91,side*1.76]):sky?[-1,1].map(side=>[-10.19,roof+.83,side*2.50]):exhausts}];
}));
export const fishingHullProfile=design=>Object.hasOwn(fittedHulls,design?.hullStyle)?fittedHulls[design.hullStyle]:null;

// The catamaran's two round-bilge demi-hulls narrow to the end of each bow.
// The cross-deck spans the water tunnel, not the hulls below the deck.
export const CATAMARAN_HULL_STATIONS=[
 [-12,2.19,.74],[-10.5,2.18,1.23],[-5,2.19,1.48],[3.5,2.19,1.48],
 [8.6,2.24,1.18],[10.7,2.36,.63],[12.2,2.57,.055],
];
// Full Circle's breakwater wheelhouse follows the forward shoulders rather than spanning air.
export const FULL_CIRCLE_CABIN_OUTLINE=[
 [6.05,-3.12],[8.05,-3.03],[9.84,-2.36],[10.98,-1.45],[11.78,-.42],
 [11.78,.42],[10.98,1.45],[9.84,2.36],[8.05,3.03],[6.05,3.12],
];
export const LANDING_RAMP_HALF_WIDTH=2.28;
export const LANDING_RAMP_HINGE=[12.15,1.71,0];

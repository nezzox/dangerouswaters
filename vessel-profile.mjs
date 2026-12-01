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
};
export const FISHING_HULL_STYLES=Object.keys(fishingHulls);
const fittedHulls=Object.fromEntries(Object.entries(fishingHulls).map(([hullStyle,model])=>{
 const [aft,bow,z,halfWidth,sill,roof,doorZ]=model.cabin,[eye,target]=model.camera;
 const door={x:aft+.78,z:doorZ};
 const exhausts=(hullStyle==='barge'?[z-.91]:hullStyle==='island'?[z+.50]:[z-.87,z+.87])
  .map((lateral,i)=>[aft+1.49+i*.20,roof+(hullStyle==='island'?1.68:1.04),lateral]);
 return [hullStyle,{...model,hullStyle,cabin:{aft,bow,z,halfWidth,sill,roof,doorZ},camera:{eye,target},door,exhausts}];
}));
export const fishingHullProfile=design=>Object.hasOwn(fittedHulls,design?.hullStyle)?fittedHulls[design.hullStyle]:null;

// The catamaran's two round-bilge demi-hulls narrow to the end of each bow.
// The cross-deck spans the water tunnel, not the hulls below the deck.
export const CATAMARAN_HULL_STATIONS=[
 [-12,2.19,.74],[-10.5,2.18,1.23],[-5,2.19,1.48],[3.5,2.19,1.48],
 [8.6,2.24,1.18],[10.7,2.36,.63],[12.2,2.57,.055],
];
export const LANDING_RAMP_HALF_WIDTH=2.28;
export const LANDING_RAMP_HINGE=[12.15,1.71,0];

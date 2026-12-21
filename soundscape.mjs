import {createWeatherMusic} from './weather-music.mjs?v=0.18.132';
import {deckDamageMix,haulEffects} from './deck-effects.mjs?v=0.18.132';
import {haulerRunning} from './line-hauler.mjs?v=0.18.132';
import {replacementPose} from './man-overboard.mjs?v=0.18.132';
import {seaFogStrength} from './maritime-fog.mjs?v=0.18.132';
export function rivalSoundMix(state,weather){
 const boat=state.rivalVessel;
 if(!boat||state.paused)return {rumble:0,detail:0,pan:0};
 const dx=boat.x-state.x,dy=boat.y-state.y,d=Math.hypot(dx,dy),fog=seaFogStrength(weather);
 const fade=Math.max(0,1-d/(750+fog*300)),rumble=fade*fade*(.58+.42*(boat.throttle||0));
 const detail=(1-fog)+fog*Math.max(0,1-d/510)**1.25;
 const heading=state.heading||0,pan=.74*(dy*Math.cos(heading)-dx*Math.sin(heading))/Math.max(1,d);
 return {rumble,detail,pan};
}
export const rivalAudibility=(state,weather)=>rivalSoundMix(state,weather).rumble;
// Procedural Web Audio: music and effects have independent gain before the limiter.
export function ambientMix(state,weather,enabled=true){const near=Math.max(0,1-Math.hypot(state.x-160,state.y-80)/1800),drive=Math.min(1,Math.abs(state.throttle||0)),on=enabled&&!state.paused?1:0;return{engine:on*(.065+drive*.075)*(state.electricDrive?.18:1),wind:on*Math.min(.20,.035+weather.wind*.0035),sea:on*Math.min(.19,.045+weather.waves*.025),rain:on*Math.min(.12,Math.max(0,weather.rain||0)*.10),harbor:on*near*.035,creak:on*Math.min(.045,weather.waves*.007),near};}
// Nightglass retains a low pulse, but its upper bass carries it over the sea and on small speakers.
export function engineVoice(state,time,wear=deckDamageMix(state).engine){
 const load=Math.min(1,Math.abs(state.throttle||0));
 const surge=wear*load*(Math.sin(time*12.7)*.30+Math.sin(time*27.3)*.10);
 const v12=!state.electricDrive&&state.career?.boat==='boat-25-1';
 const pulse=v12?1.77+.085*Math.sin(time*(11+load*9))+.048*Math.sin(time*(16+load*11)):1;
 return {
  motorHz:(state.electricDrive?90+load*180:v12?27+load*27:28+load*30)*(1+surge*.52),
  bassHz:(v12?23+load*16:14+load*15)*(1+surge*.75),
  cutoff:v12?154+load*18:180,
  motorGain:pulse*(1+surge),bassGain:(v12?.86:.55)*(1-surge*.67)
 };
}
export function createSoundscape(Context=globalThis.AudioContext){const ac=new Context(),master=ac.createGain(),limiter=ac.createDynamicsCompressor();let volume=1,musicVolume=1,music=null;master.gain.value=.8;limiter.threshold.value=-14;limiter.knee.value=18;limiter.ratio.value=5;master.connect(limiter).connect(ac.destination);
 const source=(type,frequency,cutoff,out=master)=>{const osc=ac.createOscillator(),filter=ac.createBiquadFilter(),gain=ac.createGain();osc.type=type;osc.frequency.value=frequency;filter.type='lowpass';filter.frequency.value=cutoff;gain.gain.value=0;osc.connect(filter).connect(gain).connect(out);osc.start();return{osc,gain,filter};};
 const rivalStereo=ac.createStereoPanner?.();rivalStereo?.connect(master);
 const rivalEngine=source('sawtooth',37,210,rivalStereo),rivalBass=source('triangle',22,100,rivalStereo),rivalRattle=source('triangle',194,540,rivalStereo);
 const motor=source('sawtooth',32,180),diesel=source('triangle',17,80),machine=source('sine',83,240);
 const buffer=ac.createBuffer(1,ac.sampleRate*5,ac.sampleRate),samples=buffer.getChannelData(0);let brown=0;for(let i=0;i<samples.length;i++){brown=(brown+(Math.random()*2-1)*.02)/1.02;samples[i]=brown*3.5;}
 const noise=(type,cutoff,rate)=>{const node=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();node.buffer=buffer;node.loop=true;node.playbackRate.value=rate;filter.type=type;filter.frequency.value=cutoff;gain.gain.value=0;node.connect(filter).connect(gain).connect(master);node.start();return{gain,filter};};
 const wind=noise('lowpass',850,.87),sea=noise('lowpass',440,1.13),rain=noise('highpass',1500,1.7);
 const rotor=noise('lowpass',430,1.3),winch=source('triangle',120,310),deckWinch=source('sawtooth',198,730);
 const bladePulse=ac.createOscillator(),pulseDepth=ac.createGain(),rotorEnvelope=ac.createGain();
 bladePulse.frequency.value=14;
 pulseDepth.gain.value=.47;rotorEnvelope.gain.value=.53;
 rotor.filter.disconnect();
 rotor.filter.connect(rotorEnvelope).connect(rotor.gain);
 bladePulse.connect(pulseDepth).connect(rotorEnvelope.gain);
 bladePulse.start();
 const swell=ac.createOscillator(),swellGain=ac.createGain();swell.frequency.value=.16;swellGain.gain.value=.035;swell.connect(swellGain).connect(sea.gain.gain);swell.start();
 let nextBird=ac.currentTime+10,nextCreak=ac.currentTime+5,nextHorn=ac.currentTime+50,muted=true,previousHaul=null,impactPlayed=false,lastBowImpact=0;
 const tone=(frequency,end,volume,duration,type='sine')=>{const osc=ac.createOscillator(),gain=ac.createGain();osc.type=type;osc.frequency.setValueAtTime(frequency,ac.currentTime);osc.frequency.exponentialRampToValueAtTime(end,ac.currentTime+duration);gain.gain.setValueAtTime(0,ac.currentTime);gain.gain.linearRampToValueAtTime(volume,ac.currentTime+Math.min(.08,duration*.21));gain.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+duration);osc.connect(gain).connect(master);osc.start();osc.stop(ac.currentTime+duration+.05);};
 return{ac,voyagePing(value){
  if(muted||!Number.isFinite(value)||value<=0)return;
  const level=Math.min(1,value);
  tone(720+level*85,670+level*80,.012+level*.052,.18,'sine');
  tone(1130,955,.009*level,.11,'sine');
 },updateMusic(weather,enabled){if(enabled)music??=createWeatherMusic(ac,limiter);music?.update(weather,enabled,musicVolume);},greet(){tone(104,100,.10,1.6,'triangle');tone(156,151,.04,1.55);},setVolume(value){volume=Math.max(0,Math.min(1,Number.isFinite(value)?value:1));master.gain.setTargetAtTime(muted?0:.8*volume,ac.currentTime,.08);},setMusicVolume(value){musicVolume=Math.max(0,Math.min(1,Number.isFinite(value)?value:1));},resume:()=>ac.resume(),update(state,weather,enabled,bowImpact){const mix=ambientMix(state,weather,enabled),now=ac.currentTime;master.gain.setTargetAtTime(enabled&&!state.paused?.8*volume:0,now,.18);muted=!enabled||state.paused;const set=(param,v)=>param.setTargetAtTime(v,now,.45);
 const damage=deckDamageMix(state),voice=engineVoice(state,now,damage.engine);
 set(motor.gain.gain,mix.engine*voice.motorGain);set(diesel.gain.gain,mix.engine*voice.bassGain);
 set(motor.osc.frequency,voice.motorHz);set(diesel.osc.frequency,voice.bassHz);
 set(motor.filter.frequency,voice.cutoff);
 const rival=rivalSoundMix(state,weather),heard=enabled?rival.rumble:0,load=state.rivalVessel?.throttle||0,pulse=.55+.45*Math.sin(now*30.7)*Math.sin(now*41);
 if(rivalStereo)set(rivalStereo.pan,rival.pan);
 set(rivalEngine.filter.frequency,78+132*rival.detail);
 set(rivalEngine.gain.gain,heard*(.145+.035*rival.detail)*(.82+.18*Math.sin(now*18)));
 set(rivalBass.gain.gain,heard*.15);set(rivalRattle.gain.gain,heard*.072*rival.detail*pulse);
 set(rivalEngine.osc.frequency,32+load*15+Math.sin(now*8.3)*2.1);
 set(rivalRattle.osc.frequency,165+load*38+Math.sin(now*23)*17);
 if(bowImpact&&bowImpact.serial!==lastBowImpact){
  lastBowImpact=bowImpact.serial;
  if(!muted){
   const {strength,weight}=bowImpact;
   tone(88-weight*20,34-weight*9,.11+.12*strength,.31+.19*weight,'triangle');
   tone(155,57,.04+.045*strength,.29,'sine');
  }
 }
 const hauling=state.deckJob?.kind==='haul'?state.deckJob:null,work=haulerRunning(hauling);
 set(deckWinch.gain.gain,!muted&&work?(.018+damage.winch*.041)*(1+Math.sin(now*4.9)*.13):0);
 set(deckWinch.osc.frequency,work?176+damage.winch*(46+Math.sin(now*11.1)*25):176);
 if(hauling!==previousHaul){
  if(!hauling&&previousHaul&&!impactPlayed&&!muted&&previousHaul.elapsed>=previousHaul.duration){
   tone(106,42,.20,.43,'triangle');tone(354,123,.046,.16,'triangle');
  }
  impactPlayed=false;previousHaul=hauling;
 }
 if(haulEffects(hauling).impact&&!impactPlayed){
  if(!muted){tone(106,42,.20,.43,'triangle');tone(354,123,.046,.16,'triangle');}
  impactPlayed=true;
 }set(wind.gain.gain,mix.wind);set(wind.filter.frequency,550+weather.wind*15);set(sea.gain.gain,mix.sea);set(rain.gain.gain,mix.rain);set(machine.gain.gain,mix.harbor);
 const event=state.overboard,flight=!muted&&event?.phase==='flight';
 const aircraft=flight?replacementPose(event,state,{x:state.x,y:state.y,height:0}):null;
 const remaining=aircraft?Math.hypot(aircraft.x-state.x,aircraft.y-state.y):Infinity;
 const rotorLevel=flight?.31/(1+(remaining/52)**2):0;
 set(rotor.gain.gain,rotorLevel);
 set(rotor.filter.frequency,240+rotorLevel*1500);
 set(winch.gain.gain,flight&&event.elapsed>=event.flightSeconds&&event.elapsed<event.flightSeconds+10?.035:0);
 if(!muted&&now>nextBird){if(mix.near>.25){tone(950,640,.035*mix.near,.55);tone(1150,740,.022*mix.near,.8);}nextBird=now+18+Math.random()*24;}
 if(!muted&&now>nextCreak){tone(95,49,mix.creak,1.4,'triangle');nextCreak=now+9+Math.random()*17;}
 if(!muted&&now>nextHorn){if(mix.near>.1){tone(104,102,.035*mix.near,3.5,'triangle');tone(155,153,.015*mix.near,3.5);}nextHorn=now+65+Math.random()*55;}
 }};
}

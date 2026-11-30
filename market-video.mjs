export const marketVideoClips=['01','02','03','04','05'].map(n=>`new-price-${n}.mp4`);

export function createMarketVideo(panel,video,{random=Math.random,playback=()=>({muted:true,volume:0})}={}){
 let scope=null,cycle=null,last=-1,run=0,timer;
 function hide(){
  run++;clearTimeout(timer);panel.hidden=true;video.pause();video.removeAttribute('src');video.load();
 }
 function show(){
  const choices=marketVideoClips.map((_,i)=>i).filter(i=>i!==last);
  last=choices[Math.floor(random()*choices.length)]??choices[0];
  const seq=++run;
  clearTimeout(timer);
  video.src=marketVideoClips[last];
  const {muted,volume}=playback();video.volume=volume;video.muted=muted;
  panel.hidden=false;
  timer=setTimeout(()=>{if(seq===run)hide();},16000);
  void video.play().catch(()=>{
   if(seq!==run)return;
   if(video.muted){hide();return;}
   video.muted=true;return video.play().catch(()=>{if(seq===run)hide();});
  });
 }
 video.addEventListener('ended',()=>{if(!panel.hidden&&video.ended)hide();});
 video.addEventListener('error',()=>{if(!panel.hidden&&video.error)hide();});
 return {update(nextScope,nextCycle){
   if(nextScope!==scope){
    if(!panel.hidden)hide();
    scope=nextScope;cycle=nextCycle;return;
   }
   if(!Number.isSafeInteger(nextCycle))return;
   if(Number.isSafeInteger(cycle)&&nextCycle>cycle)show();
   cycle=Math.max(cycle??0,nextCycle);
  },reset(){scope=null;cycle=null;if(!panel.hidden)hide();},
  syncVolume(){if(!panel.hidden){const p=playback();video.volume=p.volume;if(p.muted)video.muted=true;}}};
}

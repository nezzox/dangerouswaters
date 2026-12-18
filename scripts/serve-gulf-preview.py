"""Loopback-only Gulf game review with independent, unsaved scenarios."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse,parse_qs
import os,json

ROOT=Path(__file__).resolve().parents[1]
os.chdir(ROOT)
REVIEWS={
 "st-paul":"St. Paul service harbor",
 "old-harbor":"Old Harbor Ferry Dock",
 "gulf":"Gulf fishing chart",
 "cruise":"Gulf cruise ship passage",
 "dutch":"Dutch Harbor (today)",
 "christmas":"Christmas",
 "midsummer":"Midsummer",
 "halloween":"Halloween",
}
class Preview(SimpleHTTPRequestHandler):
 def do_GET(self):
  u=urlparse(self.path)
  if u.path=="/gulf-preview":
   html=(ROOT/"index.html").read_text().replace("<body>",'<body data-sandbox="true">',1)
   mode=parse_qs(u.query).get("site",["st-paul"])[0]
   if mode not in REVIEWS:mode="st-paul"
   html=html.replace('src="game.mjs?v=0.18.132"',f'src="/gulf-preview-game.mjs?site={mode}&v=0.18.132"')
   menu=' · '.join(f'<a href="/gulf-preview?site={key}" style="color:#ffd090">{name}</a>' for key,name in REVIEWS.items())
   html=html.replace('<dialog id="welcome">','<dialog id="welcome"><nav style="padding:0 0 1rem;font:12px monospace;line-height:2">'+menu+'</nav>',1)
   return self.send_data(html,"text/html; charset=utf-8")
  if u.path=="/gulf-preview-game.mjs":
   mode=parse_qs(u.query).get("site",["st-paul"])[0]
   date={"christmas":"2026-12-18","midsummer":"2027-06-25","halloween":"2027-10-31"}.get(mode)
   src=(ROOT/"game.mjs").read_text().replace('if(started&&state.playerName){ensureWorldIdentity();','if(false){ensureWorldIdentity();',1)
   if mode in {"dutch","christmas","midsummer","halloween"}:
    opts="""reviewCamera:()=>{const t=reviewQuay(LOOK,19,reviewDutch),e=reviewQuay(LOOK+OFFSET,-DIST,reviewDutch);return {target:[t.x,7.3,t.y],eye:[e.x,HEIGHT,e.y]};}"""
    if mode=="dutch":opts=opts.replace("LOOK","-99").replace("OFFSET","94").replace("DIST","210").replace("HEIGHT","110")
    else:opts=opts.replace("LOOK","45").replace("OFFSET","29").replace("DIST","55").replace("HEIGHT","30")
    if date:opts+=f",harborDate:()=>new Date('{date}T18:00:00Z')"
    src=src.replace("createScene($('scene'))","createScene($('scene'),{"+opts+"})",1)
    src=src.replace("const currentWeather=conditions(state);","const currentWeather=state.reviewWeather??conditions(state);",1)
    src=src.replace("state.lightHour=lightClock(watchHour(),now);","state.lightHour=state.reviewLightHour??lightClock(watchHour(),now);",1)
   src+='''
import {cruiseTrafficAt as reviewTraffic} from './cruise-traffic.mjs?v=0.18.132';
import {geoToWorld as reviewGeo,OLD_HARBOR_QUAY as reviewOld,ST_PAUL_QUAY as reviewPaul} from './world.mjs?v=0.18.132';
import {quayPoint as reviewQuay,QUAY as reviewDutch} from './harbor.mjs?v=0.18.132';
const review=new URL(import.meta.url).searchParams.get('site');
$('join-world').disabled=true;
$('start').textContent='ENTER THE TEST SCENARIO →';
document.querySelector('.intro-foot').textContent='HARBOR PREVIEW · NO SAVING OR MULTIPLAYER';
$('start').onclick=()=>{
 const common={playerName:'',paused:false,desiredKnots:0,moored:null,weatherOverride:null};
 if(['dutch','christmas','midsummer','halloween'].includes(review)){
  const isDark=review==='christmas'||review==='halloween';
  Object.assign(state,common,reviewQuay(46,-26,reviewDutch),{heading:reviewDutch.heading+Math.PI/2,hour:isDark?18.88:12.9,weatherOverride:'calm'});
  if(review!=='dutch'){
   const winter=review==='christmas';
   state.reviewWeather={...conditions(state),temperature:winter?-6:review==='midsummer'?15:7,snow:winter?.54:0,front:.19};
   state.reviewLightHour=isDark?19.35:14;
   visualWeather=state.reviewWeather;
  }
  cameraZoom=1.65;scene3D?.setZoom(cameraZoom);
 }else if(review==='gulf'){
  Object.assign(state,common,reviewGeo(-147.8,58.8),{hour:13,heading:.35,cargo:0});
 }else if(review==='cruise'){
  let ship=null,h=0;
  const marker=reviewGeo(-146.48,59.041);
  for(;h<120;h+=.018){
   const b=reviewTraffic(h).find(v=>v.model==='liner'&&v.emergence>.9);
   if(b&&Math.hypot(b.x-marker.x,b.y-marker.y)<540&&clearWater(b.x+185,b.y+100,40)){ship=b;break;}
  }
  if(!ship)return;
  Object.assign(state,common,{x:ship.x+185,y:ship.y+100,hour:h,heading:-2.2,weatherOverride:'calm'});
  cameraZoom=3.0;scene3D?.setZoom(cameraZoom);
 }else{
  const q=review==='old-harbor'?reviewOld:reviewPaul;
  Object.assign(state,common,reviewQuay(0,-95,q),{heading:q.heading,paused:false,hour:12.1,cargo:240,salmon:110,hull:75,fuel:100});
 }
 started=true;setTimeSpeed(1);$('welcome').close();canvas.focus();updateUI();
};
'''
   return self.send_data(src,"text/javascript; charset=utf-8")
  if u.path=="/favicon.ico":
   self.send_response(204)
   return self.end_headers()
  return super().do_GET()
 def send_data(self,s,mime):
  data=s.encode()
  self.send_response(200)
  self.send_header("Content-Type",mime)
  self.send_header("Cache-Control","no-store")
  self.send_header("Content-Length",str(len(data)))
  self.end_headers()
  self.wfile.write(data)
if __name__=="__main__":
 ThreadingHTTPServer(("127.0.0.1",19187),Preview).serve_forever()

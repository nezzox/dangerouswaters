import {lookAt,multiply,perspective} from './math3d.mjs?v=0.18.125';
import {bridgeHeights} from './deck-effects.mjs?v=0.18.125';
import {fishingHullProfile,isSkybridge,isLongwake,isNightglass,vesselExterior,workX,isSplitBow} from './vessel-profile.mjs?v=0.18.125';

export const DECK_MONITOR_WIDTH=320,DECK_MONITOR_HEIGHT=180;
const interval=1000/20;
export function createDeckCadence(){
 let next=-Infinity;
 return now=>{
  if(now<next-.02)return false;
  next=Number.isFinite(next)&&now<next+interval?next+interval:now+interval;
  return true;
 };
}
const vector=(m,[x,y,z])=>[m[0]*x+m[4]*y+m[8]*z,m[1]*x+m[5]*y+m[9]*z,m[2]*x+m[6]*y+m[10]*z];
const point=(m,v)=>vector(m,v).map((n,i)=>n+m[12+i]);
const projection=perspective(72*Math.PI/180,DECK_MONITOR_WIDTH/DECK_MONITOR_HEIGHT,.16,1200);
const gantryProjection=perspective(82*Math.PI/180,DECK_MONITOR_WIDTH/DECK_MONITOR_HEIGHT,.16,1200);
const workingSide=(center,side)=>center+Math.min(1,Math.abs(side))*((side<0?-2.8:2.8)-center);
export function deckMonitorCamera(frame,design,side=0,view='deck',hullFrame=frame){
 const hull=fishingHullProfile(design);
 if(view==='bow'){
  const bridge=vesselExterior(design),sill=bridge?bridgeHeights(bridge).sill:4.15;
  const x=isNightglass(design)?10.76:isSkybridge(design)?10.24:hull?Math.min(11.95,hull.cabin.bow+.48):design.forwardWork?11.2:7.48;
  const y=isNightglass(design)?3.58:isSkybridge(design)?3.78:hull?hull.cabin.sill+.80:sill+.84,z=hull?.cabin.z??-.24;
  const eye=point(hullFrame,[x,y,z]),target=point(hullFrame,[x+20,y-3.1,z*.45]);
  return {eye,target,vp:multiply(projection,lookAt(eye,target,vector(hullFrame,[0,1,0])))};
 }
 if(hull){
  if(isNightglass(design)||isSplitBow(design)){
   const eye=point(frame,hull.camera.eye),target=point(frame,hull.camera.target);
   return {eye,target,vp:multiply(gantryProjection,lookAt(eye,target,vector(frame,[0,1,0])))};
  }
  const eye=point(frame,hull.camera.eye),wide=hull.hullStyle==='ironline'||isSkybridge(design)||isLongwake(design);
  // The working load passes above the portal while crew and the winch stay in the lower half of the feed.
  const target=point(frame,[hull.camera.target[0],hull.camera.target[1]+(hull.hullStyle==='ironline'?1.3:0),isLongwake(design)?0:workingSide(hull.camera.target[2],side)]);
  return {eye,target,vp:multiply(wide?gantryProjection:projection,lookAt(eye,target,vector(frame,[0,1,0])))};
 }
 const profile=vesselExterior(design),bridge=profile?bridgeHeights(profile):null;
 // Just outside the deck-facing bridge glass: the opaque exterior does not
 // contain a complete walkable wheelhouse. Use the same rolled/scaled frame as live crew.
 const eye=point(frame,[workX(design,design.forwardWork?-1.27:-.58),bridge?bridge.sill+.80:5.12,-.40]);
 const target=point(frame,[workX(design,-5.7),2.85,workingSide(1.25,side)]);
 return {eye,target,vp:multiply(projection,lookAt(eye,target,vector(frame,[0,1,0])))};
}

export function createDeckCapture(gl,canvas){
 const w=DECK_MONITOR_WIDTH,h=DECK_MONITOR_HEIGHT,row=w*4;
 const context=canvas.getContext('2d',{alpha:false});
 if(!context)return null;
 const frame=gl.createFramebuffer(),color=gl.createRenderbuffer(),depth=gl.createRenderbuffer(),buffer=gl.createBuffer();
 gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
 gl.bindRenderbuffer(gl.RENDERBUFFER,color);gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,w,h);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,color);
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindRenderbuffer(gl.RENDERBUFFER,null);
 if(!ok){gl.deleteFramebuffer(frame);gl.deleteRenderbuffer(depth);gl.deleteRenderbuffer(color);gl.deleteBuffer(buffer);return null;}
 const pixels=new Uint8Array(row*h),image=context.createImageData(w,h);
 let pending=null;
 return {
  frame,
  get busy(){return !!pending;},
  submit(){
   gl.bindBuffer(gl.PIXEL_PACK_BUFFER,buffer);
   gl.bufferData(gl.PIXEL_PACK_BUFFER,pixels.byteLength,gl.STREAM_READ);
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,0);
   gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
   pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   gl.flush();
  },
  present(){
   if(!pending)return false;
   const result=gl.clientWaitSync(pending,0,0);
   if(result===gl.TIMEOUT_EXPIRED)return false;
   gl.deleteSync(pending);pending=null;
   if(result===gl.WAIT_FAILED)return false;
   gl.bindBuffer(gl.PIXEL_PACK_BUFFER,buffer);
   gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,pixels);
   gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
   for(let y=0;y<h;y++)image.data.set(pixels.subarray((h-y-1)*row,(h-y)*row),y*row);
   context.putImageData(image,0,0);
   return true;
  }
 };
}

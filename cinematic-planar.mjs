// A small planar target; render target allocation is bounded and fail-open.
export function createPlanarTarget(gl,maxWidth=768,unit=8){
 const texture=gl.createTexture(),depth=gl.createRenderbuffer(),frame=gl.createFramebuffer();
 let width=0,height=0,allocated=false;
 return {texture,frame,get width(){return width},get height(){return height},
  resize(w,h){
   const nw=Math.min(maxWidth,Math.max(1,Math.floor(w*.5))),nh=Math.max(1,Math.floor(nw*h/w));
   if(nw===width&&nh===height)return allocated;width=nw;height=nh;
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
   for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
   gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,width,height);
   gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
   allocated=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);return allocated;
  }
 };
}
export function planarMirror(point,plane){
 const distance=point[0]*plane[0]+point[1]*plane[1]+point[2]*plane[2]+plane[3];
 return point.map((v,i)=>v-2*distance*plane[i]);
}
export function planarDirection(vector,plane){
 const distance=vector[0]*plane[0]+vector[1]*plane[1]+vector[2]*plane[2];
 return vector.map((v,i)=>v-2*distance*plane[i]);
}

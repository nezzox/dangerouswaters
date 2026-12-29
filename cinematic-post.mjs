import {vertex} from './antialias.mjs';
const extract=`#version 300 es
precision highp float;uniform sampler2D image;uniform vec2 pixel;in vec2 uv;out vec4 color;
void main(){
 vec3 c=(texture(image,uv+pixel*vec2(-.5,-.5)).rgb+texture(image,uv+pixel*vec2(.5,.5)).rgb+
 texture(image,uv+pixel*vec2(-.5,.5)).rgb+texture(image,uv+pixel*vec2(.5,-.5)).rgb)*.25;
 float bright=max(c.r,max(c.g,c.b));float lum=dot(c,vec3(.2126,.7152,.0722));
 float mask=smoothstep(.64,.95,bright)*smoothstep(.36,.72,lum);
 color=vec4(c*mask,1.);
}`;
const blur=`#version 300 es
precision highp float;uniform sampler2D image;uniform vec2 direction;in vec2 uv;out vec4 color;
void main(){vec3 c=texture(image,uv).rgb*.227027;
 c+=(texture(image,uv+direction*1.384615).rgb+texture(image,uv-direction*1.384615).rgb)*.316216;
 c+=(texture(image,uv+direction*3.230769).rgb+texture(image,uv-direction*3.230769).rgb)*.070270;
 color=vec4(c,1.);}
`;
const combine=`#version 300 es
precision highp float;uniform sampler2D image;uniform sampler2D bloom;uniform vec2 conditions;uniform float quality;in vec2 uv;out vec4 color;
void main(){
 vec3 c=texture(image,uv).rgb,g=texture(bloom,uv).rgb;
 float night=1.-conditions.x,rain=conditions.y;
 float luma=dot(c,vec3(.2126,.7152,.0722));
 vec3 muted=mix(vec3(luma),c,.92-rain*.08);
 vec3 grade=muted*mix(vec3(1.026,1.014,.988),vec3(.94,1.045,1.105),night);
 // Lift shadow detail, preserve warm working lights and avoid black crush.
 grade+=vec3(.026,.030,.037)*night*(1.-smoothstep(.05,.70,luma));
 grade=mix(grade,c,smoothstep(.50,.90,luma)*.55);
 vec3 glow=g*(.19+.44*night)*(.70+.30*rain);
 color=vec4(clamp(mix(c,grade,.78)+glow,0.,1.),1.);
}`;
export function createCinematicPost(gl,program){
 const p=[extract,blur,combine].map(f=>program(vertex,f).p);
 const vao=gl.createVertexArray(),source=gl.createTexture(),textures=[gl.createTexture(),gl.createTexture()],frames=[gl.createFramebuffer(),gl.createFramebuffer()];
 let width=0,height=0,bw=0,bh=0,ready=false;
 function setup(t,w,h,sourceTexture=false){
  gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,sourceTexture?gl.RGB8:gl.RGBA8,w,h,0,sourceTexture?gl.RGB:gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
 }
 function loc(q,s){return gl.getUniformLocation(q,s)}
 function draw(q,f,w,h,t,u){
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,w,h);gl.useProgram(q);
  gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(loc(q,'image'),6);u?.(q);
  gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,3);
 }
 return (w,h,day,rain,quality)=>{
  if(!quality)return;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE6);
  if(w!==width||h!==height){
   width=w;height=h;bw=Math.max(1,Math.ceil(w/4));bh=Math.max(1,Math.ceil(h/4));setup(source,w,h,true);
   ready=true;
   textures.forEach((t,i)=>{setup(t,bw,bh);gl.bindFramebuffer(gl.FRAMEBUFFER,frames[i]);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);ready=ready&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;});
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  if(!ready){gl.activeTexture(gl.TEXTURE0);return;}
  gl.bindTexture(gl.TEXTURE_2D,source);gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
  draw(p[0],frames[0],bw,bh,source,q=>gl.uniform2f(loc(q,'pixel'),2/w,2/h));
  draw(p[1],frames[1],bw,bh,textures[0],q=>gl.uniform2f(loc(q,'direction'),1/bw,0));
  draw(p[1],frames[0],bw,bh,textures[1],q=>gl.uniform2f(loc(q,'direction'),0,1/bh));
  draw(p[2],null,w,h,source,q=>{gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,textures[0]);gl.uniform1i(loc(q,'bloom'),7);gl.uniform2f(loc(q,'conditions'),day,rain);gl.uniform1f(loc(q,'quality'),quality);});
  gl.activeTexture(gl.TEXTURE0);
 };
}

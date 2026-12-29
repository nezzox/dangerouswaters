import {size,albedo,ormHeight} from './cinematic-material-data.mjs?v=0.18.140';
export function createMarineMaterials(gl){
 const images=[albedo,ormHeight].map((src,i)=>{
  const t=gl.createTexture(),data=Uint8Array.from(atob(src),c=>c.charCodeAt(0));
  gl.activeTexture(gl.TEXTURE3+i);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,i===0?gl.SRGB8_ALPHA8:gl.RGBA8,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);
  return t;
 });
 gl.activeTexture(gl.TEXTURE0);return {bind(){images.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE3+i);gl.bindTexture(gl.TEXTURE_2D,t)});gl.activeTexture(gl.TEXTURE0);},dispose(){images.forEach(t=>gl.deleteTexture(t));}};
}

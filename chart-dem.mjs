// Inputs are a north-up WGS84 grid of little-endian uint16 quarter metres.
export function makeChartDem(raster){
 let bytes=null;
 return (lon,lat)=>{
  const u=(lon-raster.west)/(raster.east-raster.west),v=(lat-raster.north)/(raster.south-raster.north);
  if(u<0||u>1||v<0||v>1)return null;
  bytes??=Uint8Array.from(atob(raster.data),c=>c.charCodeAt(0));
  const x=Math.max(0,Math.min(raster.width-1,u*raster.width-.5)),y=Math.max(0,Math.min(raster.height-1,v*raster.height-.5));
  const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(raster.width-1,x0+1),y1=Math.min(raster.height-1,y0+1);
  const height=(a,b)=>{const i=2*(a+raster.width*b);return (bytes[i]+256*bytes[i+1])/4;};
  const mix=(a,b,t)=>a+(b-a)*t;
  return mix(mix(height(x0,y0),height(x1,y0),x-x0),mix(height(x0,y1),height(x1,y1),x-x0),y-y0);
 };
}

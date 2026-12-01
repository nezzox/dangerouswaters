import {WORLD_BOUNDS} from './world.mjs?v=0.18.110';
export function createChartView(x=0,y=0){return {x,y,scale:.064,follow:false};}
export function chartPoint(view,x,y,width,height){return {x:width/2+(x-view.x)*view.scale,y:height/2+(y-view.y)*view.scale};}
export function chartWorld(view,x,y,width,height){return {x:view.x+(x-width/2)/view.scale,y:view.y+(y-height/2)/view.scale};}
export function followVessel(view,boat){view.follow=true;view.x=boat.x;view.y=boat.y;}
export function fitPots(view,pots,width,height){
 if(!pots.length)return false;
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const {x,y} of pots){
  left=Math.min(left,x);right=Math.max(right,x);
  top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 Object.assign(view,{follow:false,x:(left+right)/2,y:(top+bottom)/2,
  scale:Math.min(.35,width*.8/Math.max(120,right-left),height*.8/Math.max(120,bottom-top))});
 return true;
}
export function updateChartFollow(view,boat){if(view.follow){view.x=boat.x;view.y=boat.y;}}
export function panChart(view,dx,dy){view.follow=false;view.x=Math.max(WORLD_BOUNDS.left,Math.min(WORLD_BOUNDS.right,view.x-dx/view.scale));view.y=Math.max(WORLD_BOUNDS.top,Math.min(WORLD_BOUNDS.bottom,view.y-dy/view.scale));}
export function zoomChart(view,factor,x,y,width,height){const anchor=chartWorld(view,x,y,width,height);view.scale=Math.max(.000045,Math.min(1.2,view.scale*factor));view.x=anchor.x-(x-width/2)/view.scale;view.y=anchor.y-(y-height/2)/view.scale;}
// Fixed screen-size arrow: legible on the planning chart without scaling into a giant marker.
export function drawGroundMotion(ctx,point,direction){if(!direction)return;ctx.save();ctx.translate(point.x,point.y-15);ctx.rotate(Math.atan2(direction.y,direction.x));ctx.setLineDash([]);ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(9,0);ctx.moveTo(3,-5);ctx.lineTo(9,0);ctx.lineTo(3,5);ctx.strokeStyle='#10272e';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#b8dbc3';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();}

// Once the real range is smaller than the boat marker, use a labeled map symbol.
export function drawSonarRange(ctx,boat,meters,scale,dpr){
 if(!meters)return;
 const actual=meters*scale,minimum=11*dpr,radius=Math.max(minimum,actual),symbol=actual<minimum;
 ctx.save();ctx.setLineDash((symbol?[1.5,3.5]:[4,4]).map(n=>n*dpr));
 ctx.beginPath();ctx.arc(boat.x,boat.y,radius,0,Math.PI*2);
 ctx.strokeStyle='#10272e';ctx.lineWidth=3.5*dpr;ctx.stroke();
 ctx.strokeStyle='#8de4ed';ctx.lineWidth=1.5*dpr;ctx.stroke();
 if(symbol){
  const label=meters+' m',offset=radius+4*dpr;
  ctx.font=`${10*dpr}px monospace`;ctx.textBaseline='middle';
  const right=boat.x+offset+ctx.measureText(label).width+3*dpr<=ctx.canvas.width;
  const x=boat.x+(right?offset:-offset);
  ctx.setLineDash([]);ctx.textAlign=right?'left':'right';
  ctx.strokeStyle='#10272e';ctx.lineWidth=3*dpr;ctx.strokeText(label,x,boat.y);
  ctx.fillStyle='#b9f4f9';ctx.fillText(label,x,boat.y);
 }
 ctx.restore();
}

export function remainingWaypoints(nav){
 if(!nav)return [];
 if(!nav.route)return [nav];
 const remaining=nav.route.slice(nav.index||0);
 if(nav.route.some(p=>p.chartWaypoint||p.pickupId)){
  return remaining.filter(p=>p.chartWaypoint||p.pickupId);
 }
 return (nav.waypoints||[nav]).filter(w=>remaining.some(p=>Math.hypot(p.x-w.x,p.y-w.y)<.01));
}

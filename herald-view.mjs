import {boatPreview} from './boat-preview.mjs?v=0.18.121';
import {buildHerald} from './herald.mjs?v=0.18.121';

function element(tag,text='',cls=''){
 const el=document.createElement(tag);
 if(text)el.textContent=text;
 if(cls)el.className=cls;
 return el;
}

// Keep the original vessel preview when WebGL is available; print a simple profile otherwise.
function vesselPlate(design){
 const figure=element('figure'),illustration=boatPreview(design),diagram=element('img','', 'herald-profile');
 const cabin=Math.min(250,Math.max(105,176+(design.length-24)*1.1));
 const beam=Math.min(18,Math.max(8,design.beam*1.5));
 const drawing=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 170"><rect width="400" height="170" fill="#cbd3cf"/><path fill="#adbeb9" d="M0 118h400v52H0z"/><path fill="#334747" d="M39 101h294l36-16-19 35-19 13H66z"/><path fill="#f0ece1" stroke="#334747" stroke-width="3" d="M${cabin} 101V${66-beam}h59l15 12v${23+beam}z"/><path stroke="#334747" stroke-width="5" d="M${cabin+22} ${66-beam}V36m15 14h-29m-106 47h63l22-26"/><path stroke="#496867" stroke-width="2" d="M52 142h98m15 0h138m17 0h40M84 150h113m21 0h105"/><path stroke="#334747" stroke-width="5" d="M${cabin+7} ${78-beam}h35"/></svg>`;
 diagram.src='data:image/svg+xml,'+encodeURIComponent(drawing);
 // The image itself has descriptive alternative text; avoid two announcements.
 diagram.alt='';diagram.setAttribute('aria-hidden','true');
 figure.append(illustration,diagram,element('figcaption',`F/V ${design.name} · ${design.length.toFixed(1)} m · Vessel profile`));
 return figure;
}
export function createHeraldView(){
 const root=element('aside','','harbor-herald'),close=element('button','×','herald-close');
 const story=element('article');let currentWorld;const shown=new Set();
 root.hidden=true;root.lang='en';root.translate=false;root.setAttribute('aria-label','Dutch Harbor Herald');
 close.type='button';close.setAttribute('aria-label','Dismiss the newspaper');
 close.onclick=()=>{root.hidden=true;if(document.activeElement===close)document.getElementById('world')?.focus({preventScroll:true});};
 root.append(close,story);document.body.append(root);
 return {update(worldId,canShow,next){
  if(worldId!==currentWorld){root.hidden=true;currentWorld=worldId;shown.clear();}
  if(!root.hidden||!canShow)return;
  let issue;do{issue=next();}while(issue&&shown.has(issue.id));
  if(!issue)return;
  shown.add(issue.id);if(shown.size>128)shown.delete(shown.values().next().value);
  const report=buildHerald(issue);
  story.replaceChildren(element('div','THE BERING SEA EDITION','herald-edition'),
   element('div','Dutch Harbor Herald','herald-masthead'),
   element('div',`${report.port} • Waterfront Desk`,'herald-byline'),
   element('h2',report.headline),element('p',report.lead,'herald-deck'),
   vesselPlate(report.design),element('p',report.receipt),element('p',report.closer+' '+report.note,'herald-comment'));
  root.hidden=false;
 }};
}

import {buildHerald} from './herald.mjs?v=0.18.132';
import {getLanguage} from './i18n.mjs?v=0.18.135';

export const HERALD_DISPLAY_MS=30_000;

export function createHeraldView({doc=document,language=getLanguage,schedule=setTimeout,cancel=clearTimeout}={}){
 function element(tag,text='',cls=''){
  const el=doc.createElement(tag);
  if(text)el.textContent=text;
  if(cls)el.className=cls;
  return el;
 }
 const root=element('aside','','harbor-herald herald-brief'),story=element('article');
 const status=element('div','','herald-live-status');
 let currentWorld,issue,timer,lastLanguage;
 const shown=new Set();

 root.hidden=true;root.translate=false;
 root.setAttribute('aria-label','Dutch Harbor Herald');
 status.translate=false;
 status.setAttribute('role','status');
 status.setAttribute('aria-atomic','true');
 root.append(story);
 const monitor=doc.getElementById('deck-monitor');
 if(monitor)monitor.after(root,status);
 else doc.body.append(root,status);

 function hide(){
  if(timer!==undefined)cancel(timer);
  timer=undefined;issue=undefined;root.hidden=true;
  status.textContent='';
 }
 function render(locale){
  const sv=locale==='sv',report=buildHerald(issue,locale);
  const title=element('div','Dutch Harbor Herald','herald-brief-masthead');
  const metrics=element('dl','','herald-brief-metrics');
  for(const [label,value] of [[report.weightLabel,report.weightText],[report.amountLabel,report.amountText]]){
   const item=element('div');item.append(element('dt',label),element('dd',value));metrics.append(item);
  }
  const supervisor=sv?'Kajchefen':'Quay supervisor';
  root.lang=status.lang=locale;
  story.replaceChildren(title,metrics,element('h2',report.headline),
   element('div',report.byline,'herald-brief-byline'),
   element('p',(sv?'”'+report.quote+'”':'“'+report.quote+'”')+' · '+supervisor,'herald-brief-quote'));
  status.textContent=`Dutch Harbor Herald: ${report.summary}. ${report.byline}. ${report.headline}. ${supervisor}: ${report.quote}`;
  lastLanguage=locale;
 }
 return {update(worldId,canShow,next){
  if(currentWorld!==worldId){hide();currentWorld=worldId;shown.clear();}
  if(!canShow){root.hidden=true;return;}
  if(!issue){
   do{issue=next();}while(issue&&shown.has(issue.id));
   if(!issue)return;
   shown.add(issue.id);
   if(shown.size>128)shown.delete(shown.values().next().value);
   render(language());
   timer=schedule(hide,HERALD_DISPLAY_MS);
  }else if(lastLanguage!==language())render(language());
  root.hidden=false;
 }};
}

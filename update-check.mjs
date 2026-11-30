// Real-time release notification, independent of the game's clock and simulation speed.
export function newerVersion(candidate,current){const parse=v=>typeof v==='string'&&/^\d+\.\d+\.\d+$/.test(v)?v.split('.').map(Number):null,a=parse(candidate),b=parse(current);if(!a||!b)return false;for(let i=0;i<3;i++){if(a[i]!==b[i])return a[i]>b[i];}return false;}
export function createUpdateChecker({currentVersion,notify,fetcher=globalThis.fetch,now=Date.now,url=new URL('./version.json',import.meta.url),interval=60000}){let last=-Infinity,busy=false;const seen=new Set();return {async check(){if(busy||now()-last<interval)return false;last=now();busy=true;const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),5000);try{const target=new URL(url);target.searchParams.set('check',String(now()));const response=await fetcher(target.href,{cache:'no-store',signal:abort.signal});if(!response.ok)return false;const body=await response.text();if(body.length>4096)return false;const release=JSON.parse(body),version=release.version;if(!newerVersion(version,currentVersion)||seen.has(version))return false;seen.add(version);notify(version,sanitizeReleaseNotes(release.notes));return true;}catch{return false;}finally{clearTimeout(timeout);busy=false;}}};}
export function watchUpdates(options){const checker=createUpdateChecker(options),check=()=>{if(!document.hidden)void checker.check();},timer=setInterval(check,60000);document.addEventListener('visibilitychange',check);addEventListener('focus',check);check();return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',check);removeEventListener('focus',check);};}

export function sanitizeReleaseNotes(raw){return Object.fromEntries(['en','sv'].map(lang=>[lang,Array.isArray(raw?.[lang])?raw[lang].filter(line=>typeof line==='string').slice(0,5).map(line=>line.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,180)).filter(Boolean):[]]));}
export function formatUpdateNotice(version,notes={},language='en'){const sv=language==='sv',lines=notes[language]?.length?notes[language]:notes.en||[],summary=lines.length?'\n\n'+(sv?'Nytt i versionen:':'What’s new:')+'\n'+lines.map(line=>'• '+line).join('\n'):'';return (sv?`En ny spelversion (${version}) har publicerats.`:`A new game version (${version}) has been published.`)+summary+'\n\n'+(sv?'Tryck Ctrl+F5 för att ladda uppdateringen. Din säsong sparas innan detta meddelande visas.':'Press Ctrl+F5 to load the update. Your current season is saved before this message.');}

// Count only an uninterrupted safe window. A failed save never triggers navigation.
export function createAutoReload({attempted,safe,save,announce,reload,delay=2000}){
 let pending=null,since=null,retryAt=0;
 return {
  offer(version){if(version!==attempted&&(!pending||newerVersion(version,pending))){pending=version;since=null;retryAt=0;}},
  tick(now){
   if(!pending||now<retryAt)return;
   if(!safe()){since=null;return;}
   if(since===null){since=now;announce(pending);return;}
   if(now-since<delay)return;
   if(!save()||reload(pending)===false){retryAt=now+10000;since=null;return;}
   attempted=pending;pending=null;since=null;
  }
 };
}

export function takeUpdateResume(record,current,now=Date.now()){
 if(typeof record?.paused!=='boolean'||!Number.isFinite(record.at)||now<record.at||now-record.at>180000||
    !(record.version===current||newerVersion(current,record.version)))return null;
 return {paused:record.paused};
}

// Presentation is based on the installed build, never the network update notice.
export function installedUpdates(releases,current,seen){
 const baseline=typeof seen==='string'&&/^\d+\.\d+\.\d+$/.test(seen)?seen:null;
 return releases.filter(r=>(r.version===current||newerVersion(current,r.version))&&
   (baseline?newerVersion(r.version,baseline):r.version===current))
  .sort((a,b)=>a.version===b.version?0:newerVersion(a.version,b.version)?-1:1)
  .map(r=>({version:r.version,notes:sanitizeReleaseNotes(r.notes)}));
}

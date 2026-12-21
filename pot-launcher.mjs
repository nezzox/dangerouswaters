// Fictional deck equipment; these constants only control capacity and animation in the game.
export const POT_LAUNCHER_PRICE=50_000_000;
export const POT_LAUNCHER_SLOTS=3;
export const POT_LAUNCHER_SPEED=2.1;
const blockedHulls=new Set(['longwake','harborhand','ironline','deepwell','splitbow','nightglass','fullcircle']);
export const potLauncherCompatible=stats=>!!stats&&stats.rival!==true&&stats.pots>POT_LAUNCHER_SLOTS&&!blockedHulls.has(stats.hullStyle);
export const potLauncherSide=stats=>stats?.hauler==='port'?-1:1;
export const potLauncherActive=(holder,stats)=>holder?.potLauncher?.owned===true&&holder.potLauncher.mounted===true&&potLauncherCompatible(stats);
export const potLauncherForSet=(holder,stats)=>potLauncherActive(holder,stats)&&holder.dualDeckCrane!==true&&!holder.longwakeWork&&
 !holder.nets?.length&&(holder.career?.fishing??holder.fishing)!=='salmon';
export const potLauncherStored=holder=>holder?.potLauncher?.owned===true&&Number.isSafeInteger(holder.potLauncher.stored)?
 Math.max(0,Math.min(POT_LAUNCHER_SLOTS,holder.potLauncher.stored)):0;
export function readPotLauncher(raw){
 if(raw?.owned!==true)return null;
 const stored=potLauncherStored({potLauncher:raw});
 return {owned:true,mounted:raw.mounted===true,stored,storedVolkov:Number.isSafeInteger(raw.storedVolkov)?Math.max(0,Math.min(stored,raw.storedVolkov)):0};
}
const specialOnDeck=holder=>Number.isFinite(holder.volkovDeck)?
 Math.max(0,Math.min(holder.deck,Math.floor(holder.volkovDeck))):0;
export function normalizePotLauncher(holder,stats){
 const setup=readPotLauncher(holder.potLauncher);
 if(!setup){delete holder.potLauncher;return;}
 if(!potLauncherCompatible(stats))setup.mounted=false;
 if(!setup.mounted&&setup.stored&&Number.isSafeInteger(holder.deck)&&holder.deck+setup.stored<=200){
  holder.volkovDeck=specialOnDeck(holder)+setup.storedVolkov;holder.deck+=setup.stored;
  setup.stored=setup.storedVolkov=0;
 }
 holder.potLauncher=setup;
}
export function changePotLauncherFit(holder,mount){
 const setup=readPotLauncher(holder.potLauncher)??{owned:true,mounted:false,stored:0,storedVolkov:0};
 if(mount){
  if(holder.deck<=POT_LAUNCHER_SLOTS||setup.stored)return false;
  const special=specialOnDeck(holder);
  setup.stored=POT_LAUNCHER_SLOTS;
  setup.storedVolkov=Math.max(0,setup.stored-(holder.deck-special));
  holder.deck-=setup.stored;holder.volkovDeck=special-setup.storedVolkov;
 }else{
  if(holder.deck+setup.stored>200)return false;
  holder.volkovDeck=specialOnDeck(holder)+setup.storedVolkov;holder.deck+=setup.stored;
  setup.stored=setup.storedVolkov=0;
 }
 setup.mounted=mount;holder.potLauncher=setup;return true;
}

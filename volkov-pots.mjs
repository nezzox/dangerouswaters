import {potLauncherStored} from './pot-launcher.mjs?v=0.18.136';
// Special pots occupy the same inventory as regular gear, with a tracked subset per hull.
export function volkovPotsOnDeck(vessel){
 const count=vessel.volkovDeck;
 return Number.isFinite(count)?Math.max(0,Math.min(Math.floor(count),Math.floor(vessel.deck||0))):0;
}
export function grantVolkovPot(vessel){
 if(vessel.deck+potLauncherStored(vessel)+(vessel.pots?.length||0)+(vessel.deckJob?.kind==='deploy'?1:0)>=200)return 0;
 const count=volkovPotsOnDeck(vessel)+1;
 vessel.deck++;
 vessel.volkovDeck=count;
 return count;
}
export function reserveDeckPot(vessel){
 const count=volkovPotsOnDeck(vessel),volkov=count>0&&count===vessel.deck;
 vessel.deck--;
 if(volkov)vessel.volkovDeck=count-1;
 return volkov;
}
export function returnDeckPot(vessel,pot){
 if(pot?.volkov===true)vessel.volkovDeck=volkovPotsOnDeck(vessel)+1;
 vessel.deck++;
}

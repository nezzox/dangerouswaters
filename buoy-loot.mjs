// Stable IDs identify recovered finds in saves. Values use ten ledger units per USD.
export const BUOY_FINDS=Object.freeze([
 ['old-shoe',0,'Old shoe','Gammal sko','One shoe, two barnacles. Still not a pair.','En sko, två havstulpaner. Fortfarande inget par.'],
 ['dented-tin',0,'Dented tin can','Bucklig konservburk','There’s nothing left of the label or the lunch.','Varken etiketten eller lunchen finns kvar.'],
 ['snapped-oar',0,'Snapped oar','Avbruten åra','The blade has been worn smooth by the sea.','Havet har slipat årbladet lent.'],
 ['bottle-note',0,'Bottle with a note','Flaska med ett brev','Someone asks for a postcard. The address has washed away.','Någon ber om ett vykort. Adressen är bortsköljd.'],
 ['brass-button',5,'Brass coat button','Rockknapp av mässing','A tiny anchor is still visible under the tarnish.','Ett litet ankare syns fortfarande under ärgen.'],
 ['lead-sinker',8,'Handmade sinker','Hemgjort sänke','Someone scratched their initials into the lead.','Någon har ristat in sina initialer i blyet.'],
 ['chipped-enamel-mug',10,'Chipped enamel mug','Kantstött emaljmugg','A faded blue rim and a handle that still holds.','En blekt blå kant och ett handtag som fortfarande håller.'],
 ['rope-splicing-fid',12,'Wooden splicing fid','Splitsnål av trä','The handle is polished from years of work.','Handtaget är blankt efter år av arbete.'],
 ['fishery-token',15,'Old cannery token','Gammal konservfabriksbricka','One side reads “Good for one meal”.','På ena sidan står det ”Gäller för en måltid”.'],
 ['china-shard',18,'Painted porcelain shard','Målad porslinsskärva','Just enough blue paint left to make out a seabird.','Precis så mycket blå färg finns kvar att en sjöfågel går att urskilja.'],
 ['green-glass-float',22,'Green glass float','Grönt glasflöte','Seaweed still clings to the old netting around the glass.','Sjögräs sitter kvar i nätet runt glaset.'],
 ['signal-whistle',28,'Brass signal whistle','Signalvissla av mässing','It still gives a clear note after a rinse.','Den ger fortfarande en klar ton efter en sköljning.'],
 ['copper-ship-key',33,'Copper ship’s key','Fartygsnyckel av koppar','Stamped “Stores”. The lock is somewhere else.','Stämplad ”Förråd”. Låset är någon annanstans.'],
 ['silver-thimble',42,'Silver thimble','Fingerborg av silver','Someone engraved a wave around the rim.','Någon har graverat en våg längs kanten.'],
 ['brass-diving-weight',50,'Marked diving weight','Märkt dykvikt','The numbers are still crisp under the salt.','Siffrorna syns fortfarande tydligt under saltet.'],
 ['navigation-lamp',58,'Navigation lamp housing','Hölje till lanterna','The copper is green, but the red glass is intact.','Kopparen är grön, men det röda glaset är helt.'],
 ['ship-compass',75,'Ship’s compass','Fartygskompass','The card still turns in its brass housing.','Rosetten rör sig fortfarande i mässingshöljet.'],
 ['harbor-watch',95,'Engraved pocket watch','Graverat fickur','It stopped at a quarter past six. The engraving survived.','Det stannade kvart över sex. Gravyren finns kvar.'],
 ['ferry-badge',120,'Old ferry badge','Gammalt färjeemblem','A numbered badge from a ferry that no longer runs.','Ett numrerat emblem från en färja som inte längre går.'],
 ['silver-captain-ring',160,'Silver captain’s ring','Kaptensring av silver','A heavy signet ring with a worn anchor and initials.','En tung klackring med ett nött ankare och initialer.'],
].map(([id,usd,en,sv,descriptionEn,descriptionSv])=>Object.freeze({
 id,value:usd*10,
 name:Object.freeze({en,sv}),
 description:Object.freeze({en:descriptionEn,sv:descriptionSv})
})));

export function buoyFindAt(roll){
 if(!Number.isFinite(roll))return null;
 const index=Math.min(BUOY_FINDS.length-1,Math.max(0,Math.floor(roll*BUOY_FINDS.length)));
 return BUOY_FINDS[index];
}
export const buoyFindById=id=>BUOY_FINDS.find(find=>find.id===id)??null;

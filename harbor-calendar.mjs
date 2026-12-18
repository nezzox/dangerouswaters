// Fixed port calendar: independent of simulation hour, weather and browser locale.
const portDate=new Intl.DateTimeFormat('en-US',{timeZone:'America/Anchorage',year:'numeric',month:'numeric',day:'numeric'});
export function dutchHarborSeason(date=new Date()){
 const {year,month,day}=Object.fromEntries(portDate.formatToParts(date).map(({type,value})=>[type,Number(value)]));
 if(month===12&&day>=1||month===1&&day<=6)return 'christmas';
 if(month===10&&day>=24||month===11&&day===1)return 'halloween';
 if(month===6){
  const midsummerEve=19+(5-new Date(Date.UTC(year,5,19)).getUTCDay()+7)%7;
  if(day>=midsummerEve-2&&day<=midsummerEve+2)return 'midsummer';
 }
 return null;
}

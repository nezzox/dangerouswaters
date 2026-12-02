const nonnegative=(n,fallback=0)=>Number.isFinite(n)?Math.max(0,n):fallback;

// A company lifetime total, not the current vessel's statistics or the cash balance.
export function companyStanding(s){
 return {landed:nonnegative(s.totalLanded,nonnegative(s.landed)),earned:nonnegative(s.totalEarned)};
}

export function recordCompanyLanding(s,kg,net){
 const {landed,earned}=companyStanding(s);
 s.totalLanded=landed+nonnegative(kg);
 s.totalEarned=earned+nonnegative(net);
}

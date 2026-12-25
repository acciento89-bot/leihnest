const windows=new Map<string,{count:number;until:number}>();
export function consumerRequestAllowed(email:string,now=Date.now()){
 for(const [key,state] of windows)if(state.until<=now)windows.delete(key);
 const global=windows.get("global")||{count:0,until:now+60_000};
 const individual=windows.get(email)||{count:0,until:now+60_000};
 if(global.count>=300||individual.count>=12)return false;
 global.count++;individual.count++;windows.set("global",global);windows.set(email,individual);return true;
}

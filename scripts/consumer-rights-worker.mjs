const url=process.env.LEGAL_WORKER_URL||"http://web:8000/api/internal/consumer-notices";
const secret=process.env.LEGAL_WORKER_SECRET;
if(!secret){console.error("Consumer worker not configured");process.exit(78)}
let running=false;
async function run(){
 if(running)return;running=true;
 try{
  const res=await fetch(url,{method:"POST",headers:{authorization:"Bearer "+secret},signal:AbortSignal.timeout(120000)});
  if(!res.ok){console.error("Consumer worker HTTP status",res.status);return}
  const j=await res.json();console.log(JSON.stringify({claimed:Number(j.claimed)||0,sent:Number(j.sent)||0,failed:Number(j.failed)||0,pendingConfirmations:Number(j.pending_confirmations)||0,openDeclarations:Number(j.open_declarations)||0}));
 }catch{console.error("Consumer worker unavailable")}finally{running=false}
}
void run();setInterval(run,30000);

import {randomUUID,createHash} from "node:crypto";
import pg from "pg";
import nodemailer from "nodemailer";
export function canonicalMailbox(value){
 const trimmed=String(value||"").trim();
 if(trimmed.length>254||/[\r\n\s<>,;:"()\\]/.test(trimmed))throw new Error("INVALID_EMAIL");
 const [local,domain,...rest]=trimmed.split("@");
 if(rest.length||!local||!domain||local.length>64||local.startsWith(".")||local.endsWith(".")||local.includes("..")||!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)||!/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(domain))throw new Error("INVALID_EMAIL");
 return local+"@"+domain.toLowerCase();
}
function smtp(){
 const e=process.env,host=e.LEGAL_SMTP_HOST,port=Number(e.LEGAL_SMTP_PORT);
 if(!host||!Number.isInteger(port)||port<1||port>65535)throw new Error("SMTP_NOT_CONFIGURED");
 const loopback=["127.0.0.1","localhost","::1"].includes(host);
 const localTesting=loopback&&e.LEGAL_LOCAL_SMTP_TEST==="true";
 if(!localTesting&&(!e.LEGAL_SMTP_USER||!e.LEGAL_SMTP_PASSWORD))throw new Error("SMTP_AUTH_REQUIRED");
 const from=canonicalMailbox(e.LEGAL_SMTP_FROM);
 const transport=nodemailer.createTransport({host,port,secure:port===465,requireTLS:!localTesting&&port!==465,
  tls:{rejectUnauthorized:true,minVersion:"TLSv1.2"},auth:e.LEGAL_SMTP_USER&&e.LEGAL_SMTP_PASSWORD?{user:e.LEGAL_SMTP_USER,pass:e.LEGAL_SMTP_PASSWORD}:undefined,
  connectionTimeout:5000,greetingTimeout:5000,socketTimeout:8000,pool:true,maxConnections:1,maxMessages:1});
 return {from,transport};
}
async function send(entry){
 const {from,transport}=smtp();
 let timer;
 const recipient=canonicalMailbox(entry.kind==="operator"||entry.kind==="contract_operator"?process.env.LEGAL_OPERATOR_EMAIL:entry.recipient);
 const operator=entry.kind==="operator"||entry.kind==="contract_operator";
 const messageId="<"+createHash("sha256").update(entry.id).digest("hex")+"@leihnest.de>";
 try{
  const result=await Promise.race([transport.sendMail({from,to:recipient,envelope:{from,to:[recipient]},messageId,
   subject:operator?"LeihNest – Vorgangsreferenz":entry.subject,text:operator?entry.reference:entry.body}),
   new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("SMTP_TIMEOUT")),20_000);})]);
  if(result.accepted?.length!==1||canonicalMailbox(result.accepted[0]).toLowerCase()!==recipient.toLowerCase())throw new Error("SMTP_NOT_ACCEPTED");
 }finally{clearTimeout(timer);transport.close();}
}
export async function deliverMail(id=null){
 const dsn=process.env.DATABASE_URL;if(!dsn)throw new Error("DATABASE_URL_REQUIRED");
 const pool=new pg.Pool({connectionString:dsn,max:1,connectionTimeoutMillis:5000});
 const token=randomUUID();
 try{
  const claimed=await pool.query(`WITH pick AS (
   SELECT id FROM "ConsumerMailDelivery" WHERE "sentAt" IS NULL AND ("leaseUntil" IS NULL OR "leaseUntil"<=NOW())
   AND "nextAttemptAt"<=NOW() AND ($1::text IS NULL OR id=$1) ORDER BY "createdAt" LIMIT 1 FOR UPDATE SKIP LOCKED)
   UPDATE "ConsumerMailDelivery" d SET "leaseToken"=$2,"leaseUntil"=NOW()+INTERVAL '2 minutes',attempts=attempts+1
   FROM pick WHERE d.id=pick.id RETURNING d.*`,[id,token]);
  if(!claimed.rowCount){
   const existing=id?await pool.query('SELECT "sentAt" FROM "ConsumerMailDelivery" WHERE id=$1',[id]):null;
   return {claimed:false,sent:Boolean(existing?.rows[0]?.sentAt)};
  }
  const entry=claimed.rows[0];
  try{
   await send(entry);
   const completed=await pool.query(`WITH marked AS (
     UPDATE "ConsumerMailDelivery" SET "sentAt"=NOW(),"leaseToken"=NULL,"leaseUntil"=NULL
     WHERE id=$1 AND "leaseToken"=$2 AND "sentAt" IS NULL RETURNING id,kind,reference,"sentAt"
    ), unlock AS (
     UPDATE "GroupSubscription" s SET "consumerMailConfirmedAt"=m."sentAt"
     FROM marked m, "CheckoutConsent" c WHERE m.kind='contract' AND s."consumerConsentId"=m.reference AND c.id=m.reference
       AND c.currency='eur' AND ((c.interval='month' AND c."confirmedPriceMinor"=499) OR (c.interval='year' AND c."confirmedPriceMinor"=3999)) RETURNING s.id)
    SELECT id FROM marked`,[entry.id,token]);
   // Stale worker may not acknowledge a newer lease. Deterministic message-id supports dedup; SMTP is at-least-once.
   return {claimed:true,sent:completed.rowCount===1};
  }catch{
   await pool.query('UPDATE "ConsumerMailDelivery" SET "nextAttemptAt"=NOW()+INTERVAL \'1 minute\',"leaseToken"=NULL,"leaseUntil"=NULL WHERE id=$1 AND "leaseToken"=$2 AND "sentAt" IS NULL',[entry.id,token]);
   return {claimed:true,sent:false};
  }
 }finally{await pool.end();}
}

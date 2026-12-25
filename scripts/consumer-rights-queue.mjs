/**
 * Restricted operations CLI. Requires the application's explicitly selected
 * database and SMTP environment. Never contacts Stripe or changes subscriptions.
 */
import pg from "pg";
import nodemailer from "nodemailer";
const {DATABASE_URL,LEGAL_SMTP_HOST,LEGAL_SMTP_PORT,LEGAL_SMTP_FROM,LEGAL_SMTP_USER,LEGAL_SMTP_PASSWORD}=process.env;
if(!DATABASE_URL)throw new Error("Explicit DATABASE_URL is required");
const pool=new pg.Pool({connectionString:DATABASE_URL});
const [command="list",reference,note]=process.argv.slice(2);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
try{
 if(command==="list"){
  const result=await pool.query('SELECT id,kind,"createdAt","emailSentAt","emailAttempts","processedAt" FROM "ConsumerRightsRequest" WHERE "processedAt" IS NULL OR "emailSentAt" IS NULL ORDER BY "createdAt" LIMIT 100');
  console.table(result.rows);
 }else if(command==="show"){
  if(!uuid.test(reference||""))throw new Error("Valid request reference required");
  const result=await pool.query('SELECT id,receipt,"processedAt","operatorNote","emailSentAt" FROM "ConsumerRightsRequest" WHERE id=$1',[reference]);
  if(!result.rowCount)throw new Error("Request not found");console.log(result.rows[0]);
 }else if(command==="resolve"){
  if(!uuid.test(reference||"")||!note?.trim()||note.length>1000)throw new Error("Provide reference and a concise verified resolution note");
  const result=await pool.query('UPDATE "ConsumerRightsRequest" SET "processedAt"=NOW(),"operatorNote"=$2 WHERE id=$1 AND "processedAt" IS NULL RETURNING id',[reference,note.trim()]);
  if(!result.rowCount)throw new Error("Request not found or already resolved");console.log("Recorded operator resolution:",reference);
 }else if(command==="retry"){
  if(!LEGAL_SMTP_HOST||!LEGAL_SMTP_PORT||!LEGAL_SMTP_FROM)throw new Error("SMTP configuration required");
  const port=Number(LEGAL_SMTP_PORT);
  if(!Number.isInteger(port)||port<1||port>65535)throw new Error("Invalid SMTP port");
  const loopback=["127.0.0.1","localhost","::1"].includes(LEGAL_SMTP_HOST);
  const transport=nodemailer.createTransport({host:LEGAL_SMTP_HOST,port,secure:port===465,requireTLS:!loopback&&port!==465,
   auth:LEGAL_SMTP_USER&&LEGAL_SMTP_PASSWORD?{user:LEGAL_SMTP_USER,pass:LEGAL_SMTP_PASSWORD}:undefined,
   connectionTimeout:5000,greetingTimeout:5000,socketTimeout:8000});
  // One-minute lease; persistent retry after failure. Only rows not yet acknowledged.
  let succeeded=0,failed=0,claimed=0;
  for(let n=0;n<20;n++){
  const due=await pool.query(`WITH pick AS (
    SELECT id FROM "ConsumerRightsRequest" WHERE "emailSentAt" IS NULL AND ("nextAttemptAt" IS NULL OR "nextAttemptAt"<=NOW())
    ORDER BY "createdAt" FOR UPDATE SKIP LOCKED LIMIT 1)
    UPDATE "ConsumerRightsRequest" e SET "nextAttemptAt"=NOW()+INTERVAL '1 minute',"emailAttempts"="emailAttempts"+1
    FROM pick WHERE e.id=pick.id RETURNING e.id,e.email,e.locale,e.receipt`);
  if(!due.rowCount)break;claimed++;
  const entry=due.rows[0];
   try{
    const message=await transport.sendMail({from:LEGAL_SMTP_FROM,to:entry.email,
     subject:entry.locale==="de"?"LeihNest – Eingangsbestätigung":"LeihNest – acknowledgement of receipt",text:entry.receipt});
    if(!message.accepted?.length)throw new Error("SMTP not accepted");
    await pool.query('UPDATE "ConsumerRightsRequest" SET "emailSentAt"=NOW(),"nextAttemptAt"=NULL WHERE id=$1',[entry.id]);succeeded++;
   }catch{failed++;} // no PII, provider credentials or raw mail errors in logs
  }
  console.log({claimed,succeeded,failed});
  if(failed)process.exitCode=1;
 }else throw new Error("Usage: list | show <uuid> | retry | resolve <uuid> <verified outcome>");
}finally{await pool.end();}

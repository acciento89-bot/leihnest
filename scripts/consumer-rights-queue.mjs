/** Restricted operator CLI. Never changes subscriptions or calls payment providers. */
import pg from "pg";
import {deliverMail} from "./consumer-mail.mjs";
const {DATABASE_URL}=process.env;if(!DATABASE_URL)throw new Error("Explicit DATABASE_URL is required");
const pool=new pg.Pool({connectionString:DATABASE_URL});
const [command="list",reference,verifiedContract,actualDate,note]=process.argv.slice(2);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const isoDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||"")&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
try{
 if(command==="list"){
  const pending=await pool.query('SELECT id,kind,"createdAt","processedAt" FROM "ConsumerRightsRequest" WHERE "processedAt" IS NULL ORDER BY "createdAt" LIMIT 100');
  const mails=await pool.query('SELECT reference,kind,"createdAt",attempts,"nextAttemptAt" FROM "ConsumerMailDelivery" WHERE "sentAt" IS NULL ORDER BY "createdAt" LIMIT 100');
  const contractPending=await pool.query(`SELECT c.id,c.interval,c."confirmedAt",c."confirmedPriceMinor",c.currency,s."consumerMailConfirmedAt"
   FROM "CheckoutConsent" c JOIN "GroupSubscription" s ON s."consumerConsentId"=c.id
   WHERE s."consumerMailConfirmedAt" IS NULL ORDER BY c."createdAt" LIMIT 100`);
  console.table(pending.rows);console.table(mails.rows);console.table(contractPending.rows);
 }else if(command==="show"){
  if(!uuid.test(reference||""))throw new Error("Valid request reference required");
  const result=await pool.query('SELECT id,receipt,"processedAt","operatorNote","actualTerminationDate","verifiedContractReference","resolutionReceipt" FROM "ConsumerRightsRequest" WHERE id=$1',[reference]);
  if(result.rowCount)console.log(result.rows[0]);
  else{
   const contract=await pool.query('SELECT id,"groupId","stripeSessionId","stripeSubscriptionId","confirmedAt","confirmedPriceMinor",currency,confirmation FROM "CheckoutConsent" WHERE id=$1',[reference]);
   if(contract.rowCount)console.log(contract.rows[0]);
   else{
    const deliveries=await pool.query('SELECT reference,kind,"createdAt","sentAt",attempts FROM "ConsumerMailDelivery" WHERE reference=$1',[reference]);
    if(!deliveries.rowCount)throw new Error("Request not found");console.table(deliveries.rows);
   }
  }
 }else if(command==="resolve"){
  if(!uuid.test(reference||"")||!verifiedContract?.trim()||verifiedContract.length>150||!note?.trim()||note.length>1000)throw new Error("Provide verified reference, matched contract, confirmed date (or - for withdrawal), verified operator note");
  const client=await pool.connect();try{
   await client.query("BEGIN");
   const result=await client.query('SELECT * FROM "ConsumerRightsRequest" WHERE id=$1 AND "processedAt" IS NULL FOR UPDATE',[reference]);
   if(!result.rowCount)throw new Error("Request not found or already resolved");
   const entry=result.rows[0];if(entry.kind==="cancellation"&&!isoDate(actualDate))throw new Error("Verified actual termination date required");
   if(entry.kind==="withdrawal"&&actualDate!=="-")throw new Error("Use - for processed withdrawal");
   const de=entry.locale==="de",now=new Date();
   const body=[de?"LeihNest – Bestätigung der Vertragsbearbeitung":"LeihNest – contract processing confirmation",
    (de?"Vorgang: ":"Reference: ")+reference,(de?"Zugeordneter Vertrag: ":"Verified contract: ")+verifiedContract.trim(),(de?"Bearbeitungszeit (UTC): ":"Processed (UTC): ")+now.toISOString(),
    entry.kind==="cancellation"?(de?"Bestätigtes Vertragsende: ":"Confirmed contract termination date: ")+actualDate:(de?"Der Widerruf wurde bearbeitet.":"The withdrawal has been processed.")].join("\n");
   await client.query('UPDATE "ConsumerRightsRequest" SET "processedAt"=$2,"operatorNote"=$3,"verifiedContractReference"=$4,"actualTerminationDate"=$5,"resolutionReceipt"=$6 WHERE id=$1',[reference,now,note.trim(),verifiedContract.trim(),entry.kind==="cancellation"?actualDate:null,body]);
   await client.query('INSERT INTO "ConsumerMailDelivery" (id,reference,kind,recipient,locale,subject,body) VALUES($1,$2,$3,$4,$5,$6,$7)',[reference+":resolution",reference,"resolution",entry.email,entry.locale,de?"LeihNest – Bestätigung der Vertragsbearbeitung":"LeihNest – contract processing confirmation",body]);
   await client.query("COMMIT");
  }catch(error){await client.query("ROLLBACK");throw error;}finally{client.release();}
  const sent=await deliverMail(reference+":resolution");console.log({reference,recorded:true,mailSent:sent.sent});
  if(!sent.sent)process.exitCode=1;
 }else if(command==="retry"){
  let succeeded=0,failed=0,claimed=0;
  for(let n=0;n<20;n++){const result=await deliverMail();if(!result.claimed)break;claimed++;if(result.sent)succeeded++;else failed++;}
  console.log({claimed,succeeded,failed});if(failed)process.exitCode=1;
 }else throw new Error("Usage: list | show <uuid> | retry | resolve <uuid> <verified-contract-ref> <YYYY-MM-DD or -> <verified-note>");
}finally{await pool.end();}

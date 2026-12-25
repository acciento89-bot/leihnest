/* Operator-only: executable via protected server shell with configured DB.
 * No Stripe calls, account modifications, or automatic refunds. */
import pg from "pg";
import {readFileSync} from "node:fs";
if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL required");
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL});
const [cmd="list",kind,id,pageRaw]=process.argv.slice(2);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const mail=/^[A-Za-z0-9!#$%&'*/=?^_`{|}~+-]+(?:\.[A-Za-z0-9!#$%&'*/=?^_`{|}~+-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const validDate=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const table=kind==="withdrawal"?"withdrawal_requests":kind==="cancellation"?"cancellation_requests":null;
try{
 if(cmd==="list"){
  const offset=Math.min(10000,Math.max(0,Number.parseInt(kind||"0",10)||0))*50;
  const r=await pool.query(`SELECT * FROM (SELECT id,'withdrawal' kind,submitted_at,processed_at FROM withdrawal_requests UNION ALL SELECT id,'cancellation',submitted_at,processed_at FROM cancellation_requests) q WHERE processed_at IS NULL OR EXISTS (SELECT 1 FROM consumer_notice_outbox m WHERE (m.withdrawal_id=q.id OR m.cancellation_id=q.id) AND sent_at IS NULL) ORDER BY submitted_at,id LIMIT 50 OFFSET $1`,[offset]);console.table(r.rows);console.log({pendingDeliveries:Number((await pool.query("SELECT COUNT(*) FROM consumer_notice_outbox WHERE sent_at IS NULL")).rows[0].count)});
 }else if(cmd==="show"){
  if(!table||!uuid.test(id||""))throw new Error("Specify kind and UUID");
  const r=await pool.query(`SELECT * FROM ${table} WHERE id=$1`,[id]);if(!r.rowCount)throw new Error("Not found");
  // Only deliberate reference-specific access from authenticated operator shell.
  console.log(r.rows[0]);
 }else if(cmd==="resolve"){
  if(!table||!uuid.test(id||""))throw new Error("Specify kind and UUID");
  const input=JSON.parse(readFileSync(0,"utf8"));
  if(input.identityVerified!==true||input.contractVerified!==true||typeof input.operator!=="string"||input.operator.length<2||input.operator.length>100||typeof input.note!=="string"||input.note.trim().length<3||input.note.length>500)throw new Error("Verified operator and contract evidence required");
  const recipient=typeof input.verifiedRecipient==="string"?input.verifiedRecipient.trim().toLowerCase():"";
  if(kind==="cancellation"&&(input.recipientVerified!==true||recipient.length>254||!mail.test(recipient)||!validDate(input.effectiveEndDate)||typeof input.verifiedContractReference!=="string"||input.verifiedContractReference.trim().length<3||input.verifiedContractReference.length>240||/[\r\n\x00]/.test(input.verifiedContractReference)))throw new Error("Verified recipient, contract reference and real effective end required");
  const db=await pool.connect();try{await db.query("BEGIN");
   const q=await db.query(`SELECT id,locale,submitted_at FROM ${table} WHERE id=$1 AND processed_at IS NULL FOR UPDATE`,[id]);if(!q.rowCount)throw new Error("Request not open");
   if(kind==="withdrawal"){await db.query("UPDATE withdrawal_requests SET processed_at=NOW(),processed_by=$2,resolution_note=$3 WHERE id=$1",[id,input.operator,input.note.trim()]);}
   else{
    const r=await db.query("UPDATE cancellation_requests SET reviewed_at=NOW(),processed_at=NOW(),processed_by=$2,resolution_note=$3,effective_end_date=$4::date,verified_recipient=$5,verified_contract_reference=$6 WHERE id=$1 RETURNING reviewed_at",[id,input.operator,input.note.trim(),input.effectiveEndDate,recipient,input.verifiedContractReference.trim()]);
    const en=q.rows[0].locale==="en", title=en?"LeihNest – confirmed effective termination date":"LeihNest – Bestätigung des tatsächlichen Vertragsendes";
    const text=[title,(en?"Reference: ":"Vorgangsnummer: ")+id,(en?"Verified contract: ":"Geprüfter Vertrag: ")+input.verifiedContractReference.trim(),(en?"Received (UTC): ":"Eingang (UTC): ")+new Date(q.rows[0].submitted_at).toISOString(),(en?"Effective termination date: ":"Wirksames Vertragsende: ")+input.effectiveEndDate,(en?"Confirmed (UTC): ":"Bestätigt (UTC): ")+new Date(r.rows[0].reviewed_at).toISOString()].join("\n");
    await db.query("INSERT INTO consumer_notice_outbox(cancellation_id,audience,recipient,subject,message_text) VALUES($1,'completion',$2,$3,$4)",[id,recipient,title,text]);
   }
   await db.query("COMMIT");console.log("Verified resolution recorded; no automatic payment or account action.");
  }catch(e){await db.query("ROLLBACK");throw e}finally{db.release()}
 }else throw new Error("Usage: list [page] | show withdrawal|cancellation UUID | resolve withdrawal|cancellation UUID < verified-json");
}catch(e){console.error("Operator command failed:",["Specify kind and UUID","Not found","Verified operator and contract evidence required","Verified recipient, contract reference and real effective end required","Request not open","Usage: list [page] | show withdrawal|cancellation UUID | resolve withdrawal|cancellation UUID < verified-json"].includes(e.message)?e.message:"operation failed");process.exitCode=1}
finally{await pool.end()}

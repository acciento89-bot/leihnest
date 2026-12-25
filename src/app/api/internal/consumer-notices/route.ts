import {timingSafeEqual} from "node:crypto";
import {query} from "@/features/consumer-rights/rights-db";
import {processConsumerOutbox} from "@/features/consumer-rights/consumer-outbox";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function POST(request:Request){
 const secret=process.env.LEGAL_WORKER_SECRET, expected=Buffer.from(secret?"Bearer "+secret:""),received=Buffer.from(request.headers.get("authorization")??"");
 if(!secret||expected.length!==received.length||!timingSafeEqual(expected,received))return Response.json({error:"unauthorized"},{status:401});
 const recipient=process.env.LEGAL_OPERATOR_EMAIL?.trim()||"contact@kamilunavo.com";
 for(const [table,column] of [["withdrawal_requests","withdrawal_id"],["cancellation_requests","cancellation_id"]] as const){
  await query(`INSERT INTO consumer_notice_outbox(${column},audience,recipient,subject,message_text) SELECT id,'operator_overdue',$1,'[LeihNest] Offene Vertragserklärung','Referenz: '||id::text FROM ${table} WHERE processed_at IS NULL AND submitted_at<NOW()-INTERVAL '24 hours' ON CONFLICT(${column},audience) DO NOTHING`,[recipient]);
 }
 const result=await processConsumerOutbox();
 await query("DELETE FROM consumer_rate_buckets WHERE expires_at<NOW()-INTERVAL '24 hours'");
 const health=(await query("SELECT (SELECT COUNT(*)::int FROM consumer_notice_outbox WHERE sent_at IS NULL AND audience IN ('customer','completion') AND created_at<NOW()-INTERVAL '5 minutes') AS pending_confirmations,((SELECT COUNT(*) FROM withdrawal_requests WHERE processed_at IS NULL)+(SELECT COUNT(*) FROM cancellation_requests WHERE processed_at IS NULL))::int AS open_declarations")).rows[0];
 return Response.json({...result,...health},{status:result.configured?200:503,headers:{"Cache-Control":"no-store"}});
}

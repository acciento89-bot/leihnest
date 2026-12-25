import { canonicalRecipient,requestFingerprint,hmacSecret } from "@/features/consumer-rights/hardening";
import { ZodError } from "zod";
import { persistConsumerRequest,deliverConsumerReceipt } from "@/features/consumer-rights/service";
import { consumerRequestAllowed } from "@/features/consumer-rights/limit";

export async function POST(request:Request){
 // Reject cross-site submissions and large bodies; no login/session required.
 const origin=request.headers.get("origin");
 const allowed=[new URL(request.url).origin,process.env.PUBLIC_URL,process.env.BETTER_AUTH_URL].filter(Boolean).map(v=>v!.replace(/\/$/,""));
 if(origin&&!allowed.includes(origin))return Response.json({error:"ORIGIN"},{status:403});
 if(!request.headers.get("content-type")?.startsWith("application/json"))return Response.json({error:"CONTENT_TYPE"},{status:415});
 if(Number(request.headers.get("content-length")||"0")>12_000)return Response.json({error:"TOO_LARGE"},{status:413});
 try{
  if(!request.body)return Response.json({error:"INVALID_REQUEST"},{status:400});
  const reader=request.body.getReader(), chunks:Uint8Array[]=[];let size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;
   if(size>12_000){await reader.cancel();return Response.json({error:"TOO_LARGE"},{status:413});}chunks.push(value);
  }
  const text=Buffer.concat(chunks).toString("utf8");
  const data=JSON.parse(text);
  // Repeated clicks use an idempotency identifier. Rate limit only repeated attempts per
  // submitted address and origin; stored receipts are not lost on delivery failure.
  const email=canonicalRecipient(typeof data?.email==="string"?data.email:"").toLowerCase();
  const rateKey=requestFingerprint("consumer-rate",email,hmacSecret());
  if(!consumerRequestAllowed(rateKey))return Response.json({error:"RATE_LIMIT"},{status:429});
  const entry=await persistConsumerRequest(data);
  const emailSent=await deliverConsumerReceipt(entry.id);
  return Response.json({id:entry.id,receivedAt:entry.createdAt.toISOString(),receipt:entry.receipt,emailSent},{status:201,headers:{"Cache-Control":"no-store"}});
 }catch(error){
  if(error instanceof ZodError||error instanceof SyntaxError||(error instanceof Error&&error.message==="INVALID_EMAIL"))return Response.json({error:"INVALID_REQUEST"},{status:400});
  if(error instanceof Error&&error.message==="REQUEST_ID_CONFLICT")return Response.json({error:"REQUEST_ID_CONFLICT"},{status:409});
  return Response.json({error:"TEMPORARY_FAILURE"},{status:503});
 }
}

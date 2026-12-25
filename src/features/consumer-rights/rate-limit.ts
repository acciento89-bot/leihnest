import {query} from "./rights-db";
export async function consumeRateLimit(input:{key:string,limit:number,windowSeconds:number}){
const {rows}=await query<{count:number}>(`INSERT INTO consumer_rate_buckets(bucket_key,count,updated_at,expires_at) VALUES($1,1,NOW(),NOW()+$2*INTERVAL '1 second') ON CONFLICT(bucket_key) DO UPDATE SET count=CASE WHEN consumer_rate_buckets.expires_at<=NOW() THEN 1 ELSE consumer_rate_buckets.count+1 END,updated_at=NOW(),expires_at=CASE WHEN consumer_rate_buckets.expires_at<=NOW() THEN NOW()+$2*INTERVAL '1 second' ELSE consumer_rate_buckets.expires_at END RETURNING count`,[input.key,input.windowSeconds]);return {allowed:rows[0].count<=input.limit,retryAfterSeconds:input.windowSeconds};
}

import {handleConsumerNotice} from "@/features/consumer-rights/consumer-notice-route";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export function POST(request:Request){return handleConsumerNotice(request,"cancellation");}

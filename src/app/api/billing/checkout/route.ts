import { annualCheckoutReady,checkoutConsentSchema } from "@/features/consumer-rights/hardening";
import { legalCheckoutReady } from "@/features/consumer-rights/model";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { getPrimaryMembership } from "@/features/groups/group-service";
import { consumeLimit } from "@/features/media/rate-limit";
import { createCheckout } from "@/features/billing/billing-service";

const input=z.object({interval:z.enum(["month","year"]),consent:z.unknown().optional()});

export async function POST(request:Request){
  const session=await auth.api.getSession({headers:await headers()});if(!session)return Response.json({error:"UNAUTHORIZED"},{status:401});
  const membership=await getPrimaryMembership(session.user.id);if(!membership)return Response.json({error:"FORBIDDEN"},{status:403});
  if(!consumeLimit(`billing:${session.user.id}`,5,60_000))return Response.json({error:"RATE_LIMIT"},{status:429});
  const parsed=input.safeParse(await request.json().catch(()=>null));if(!parsed.success)return Response.json({error:"INVALID_REQUEST"},{status:400});
  if(!legalCheckoutReady())return Response.json({error:"CHECKOUT_LEGAL_REVIEW_REQUIRED"},{status:503});
  if(parsed.data.interval==="year"&&!annualCheckoutReady())return Response.json({error:"YEARLY_RENEWAL_REVIEW_REQUIRED"},{status:503});
  const consent=checkoutConsentSchema.safeParse(parsed.data.consent);
  if(!consent.success||consent.data.termsVersion!==process.env.LEGAL_TERMS_VERSION)return Response.json({error:"CONTRACT_CONSENT_REQUIRED"},{status:400});
  try{return Response.json({url:await createCheckout(membership.groupId,session.user.id,parsed.data.interval,consent.data)});}
  catch(error){
    const code=error instanceof Error?error.message:"BILLING_ERROR";
    const status=code==="FORBIDDEN"?403:code==="SUBSCRIPTION_EXISTS"||code==="CHECKOUT_PENDING"?409:code==="STRIPE_NOT_CONFIGURED"||code==="CONTRACT_TERMS_UNAVAILABLE"?503:500;
    return Response.json({error:code},{status});
  }
}

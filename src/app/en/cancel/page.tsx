import {ConsumerPage} from "@/components/consumer-rights/page";
import { publicMetadata } from "@/lib/public-metadata";

export const metadata = publicMetadata(
  "/en/cancel",
  "Cancel contracts here",
  "Submit a cancellation declaration for your own LeihNest contract without signing in. State the contract reference and requested end date.",
  "/kuendigung"
);

export const dynamic="force-dynamic";
export default function Page(){return <ConsumerPage kind="cancellation" locale="en"/>;}

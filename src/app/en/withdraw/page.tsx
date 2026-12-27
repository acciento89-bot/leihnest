import {ConsumerPage} from "@/components/consumer-rights/page";
import { publicMetadata } from "@/lib/public-metadata";

export const metadata = publicMetadata(
  "/en/withdraw",
  "Withdraw from contract",
  "Use the form to withdraw from your LeihNest contract, review your details before sending and consult the withdrawal information and model form.",
  "/widerruf"
);

export const dynamic="force-dynamic";
export default function Page(){return <ConsumerPage kind="withdrawal" locale="en"/>;}

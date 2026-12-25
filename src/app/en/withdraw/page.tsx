import type {Metadata} from "next";
import {ConsumerPage} from "@/components/consumer-rights/page";
export const metadata:Metadata={title:'Withdraw from contract',alternates:{canonical:"/en/withdraw",languages:{"de-DE":"/widerruf",en:"/en/withdraw"}}};
export const dynamic="force-dynamic";
export default function Page(){return <ConsumerPage kind="withdrawal" locale="en"/>;}

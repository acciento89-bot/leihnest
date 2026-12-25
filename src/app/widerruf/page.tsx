import type {Metadata} from "next";
import {ConsumerPage} from "@/components/consumer-rights/page";
export const metadata:Metadata={title:'Vertrag widerrufen',alternates:{canonical:"/widerruf",languages:{"de-DE":"/widerruf",en:"/en/withdraw"}}};
export const dynamic="force-dynamic";
export default function Page(){return <ConsumerPage kind="withdrawal" locale="de"/>;}

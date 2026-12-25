import type {Metadata} from "next";
import {ConsumerPage} from "@/components/consumer-rights/page";
export const metadata:Metadata={title:'Verträge hier kündigen',alternates:{canonical:"/kuendigung",languages:{"de-DE":"/kuendigung",en:"/en/cancel"}}};
export const dynamic="force-dynamic";
export default function Page(){return <ConsumerPage kind="cancellation" locale="de"/>;}

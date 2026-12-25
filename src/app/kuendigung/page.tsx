import type { Metadata } from "next";
import { ConsumerRightsPage } from "@/components/consumer-rights/request-page";
export const metadata:Metadata={title:"Verträge hier kündigen",robots:{index:false,follow:true}};
export default function Page(){return <ConsumerRightsPage locale="de" kind="cancellation"/>;}

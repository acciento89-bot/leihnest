import type { Metadata } from "next";
import { ConsumerRightsPage } from "@/components/consumer-rights/request-page";
export const metadata:Metadata={title:"Cancel contracts here",robots:{index:false,follow:true}};
export default function Page(){return <ConsumerRightsPage locale="en" kind="cancellation"/>;}

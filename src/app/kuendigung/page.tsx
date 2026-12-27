import {ConsumerPage} from "@/components/consumer-rights/page";
import { publicMetadata } from "@/lib/public-metadata";

export const metadata = publicMetadata(
  "/kuendigung",
  "Verträge hier kündigen",
  "Erkläre die Kündigung deines eigenen LeihNest-Vertrags ohne Anmeldung. Das Formular erfasst die Vertragsreferenz und den gewünschten Termin.",
  "/en/cancel"
);

export const dynamic="force-dynamic";
export default function Page(){return <ConsumerPage kind="cancellation" locale="de"/>;}

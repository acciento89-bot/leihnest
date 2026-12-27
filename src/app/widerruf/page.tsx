import {ConsumerPage} from "@/components/consumer-rights/page";
import { publicMetadata } from "@/lib/public-metadata";

export const metadata = publicMetadata(
  "/widerruf",
  "Vertrag widerrufen",
  "Hier findest du das Formular für den Widerruf eines eigenen LeihNest-Vertrags sowie die Widerrufsbelehrung und das freiwillige Musterformular.",
  "/en/withdraw"
);

export const dynamic="force-dynamic";
export default function Page(){return <ConsumerPage kind="withdrawal" locale="de"/>;}

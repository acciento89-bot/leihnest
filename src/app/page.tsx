import { ReferenceHome } from "@/components/home/reference-home";
import { publicMetadata } from "@/lib/public-metadata";

export const metadata = publicMetadata(
  "/",
  "Gemeinsames Inventar und Ausleihen organisieren",
  "Teilt und verwaltet euer Inventar in privaten Gruppen: für Familien, Vereine und Gemeinschaften. Reservierungen, Ausleihen und Rückgaben im Überblick.",
  "/en"
);

export default function Home(){ return <ReferenceHome locale="de"/>; }

import { ReferenceHome } from "@/components/home/reference-home";
import { publicMetadata } from "@/lib/public-metadata";

export const metadata = publicMetadata(
  "/en",
  "Shared inventory and loan management",
  "Manage shared items in a private space for families, clubs and communities. Keep track of reservations, loans and returns together.",
  "/"
);

export default function EnglishHome(){ return <ReferenceHome locale="en"/>; }

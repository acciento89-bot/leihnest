import Link from "next/link";
export function ConsumerRightsLinks({locale}:{locale:"de"|"en"}){
 const en=locale==="en";
 return <><Link href={en?"/en/contract-information":"/vertragsinformationen"}>{en?"Contract information":"Vertragsinformationen"}</Link>
 <Link href={en?"/en/cancel":"/kuendigung"}>{en?"Cancel contracts here":"Verträge hier kündigen"}</Link>
 <Link href={en?"/en/withdraw":"/widerruf"}>{en?"Withdraw from contract":"Vertrag widerrufen"}</Link></>;
}

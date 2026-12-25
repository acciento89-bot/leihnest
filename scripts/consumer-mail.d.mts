export function canonicalMailbox(value:unknown):string;
export function deliverMail(id?:string|null):Promise<{claimed:boolean;sent:boolean}>;

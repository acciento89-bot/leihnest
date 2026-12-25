import {Pool,type QueryResultRow} from "pg";
const state=globalThis as typeof globalThis & {leihnestRightsPool?:Pool};
export function getDb(){if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL_REQUIRED");return state.leihnestRightsPool??=new Pool({connectionString:process.env.DATABASE_URL,max:5,idleTimeoutMillis:30000,connectionTimeoutMillis:5000});}
export function query<T extends QueryResultRow=QueryResultRow>(text:string,values:unknown[]=[]){return getDb().query<T>(text,values)}

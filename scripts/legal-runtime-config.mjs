import {constants,openSync,fstatSync,readFileSync,closeSync} from "node:fs";
const webKeys=["LEGAL_SMTP_HOST","LEGAL_SMTP_PORT","LEGAL_SMTP_USER","LEGAL_SMTP_PASSWORD","LEGAL_SMTP_FROM","LEGAL_SMTP_SECURE","LEGAL_OPERATOR_EMAIL","LEGAL_WORKER_SECRET"];
const workerKeys=["LEGAL_WORKER_SECRET"];
const mailbox=/^[A-Za-z0-9!#$%&'*/=?^_`{|}~+-]+(?:\.[A-Za-z0-9!#$%&'*/=?^_`{|}~+-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const invalid=()=>new Error("invalid legal runtime configuration");
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
export function validateLegalConfig(role,data){
 const required=role==="web"?webKeys:role==="worker"?workerKeys:null;
 if(!required||!data||typeof data!=="object"||Array.isArray(data)||Object.keys(data).length!==required.length)throw invalid();
 if(required.some(k=>!own(data,k)||typeof data[k]!=="string"||!data[k]||data[k].length>4096||/[\x00-\x1f\x7f]/.test(data[k])))throw invalid();
 if(!/^[A-Za-z0-9_-]{32,128}$/.test(data.LEGAL_WORKER_SECRET))throw invalid();
 if(role==="web"){
  const port=Number(data.LEGAL_SMTP_PORT);
  const from=/^(?:[^<>\r\n]+ <([^<>]+)>|([^<>]+))$/.exec(data.LEGAL_SMTP_FROM);
  if(!/^[A-Za-z0-9.:-]{1,253}$/.test(data.LEGAL_SMTP_HOST)||!/^\d{1,5}$/.test(data.LEGAL_SMTP_PORT)||!Number.isInteger(port)||port<1||port>65535||
     !["true","false"].includes(data.LEGAL_SMTP_SECURE)||!mailbox.test(data.LEGAL_OPERATOR_EMAIL)||!from||!mailbox.test(from[1]??from[2]))throw invalid();
 }
 return Object.fromEntries(required.map(k=>[k,data[k]]));
}
export function loadLegalRuntimeConfig(role,file,env=process.env){
 let fd;
 try{
  fd=openSync(file,constants.O_RDONLY|constants.O_NOFOLLOW);
  const stat=fstatSync(fd);
  if(!stat.isFile()||stat.uid!==process.getuid()||(stat.mode&0o077)!==0||(stat.mode&0o400)===0||stat.size<2||stat.size>16384)throw invalid();
  const values=validateLegalConfig(role,JSON.parse(readFileSync(fd,"utf8")));
  for(const key of webKeys){
   if(env[key]!==undefined&&(!own(values,key)||env[key]!==values[key]))throw invalid();
  }
  Object.assign(env,values);
 }catch{throw invalid()}finally{if(fd!==undefined)closeSync(fd)}
}

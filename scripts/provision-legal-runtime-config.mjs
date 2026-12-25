/* Operator-only, no network. Mount existing protected runtime.env read-only and
 * the newly created owner-only destination directory. Never run on live mount
 * paths without explicit deployment approval. Initial provision only. */
import {constants,openSync,fstatSync,readFileSync,closeSync,writeFileSync,fchmodSync,fchownSync,unlinkSync,statSync} from "node:fs";
import {join} from "node:path";
import {validateLegalConfig} from "./legal-runtime-config.mjs";
const [from,to,...extra]=process.argv.slice(2);
let src;const created=[];
try{
 if(process.getuid()!==0||!from||!to||extra.length)throw Error();
 const dest=statSync(to);
 if(!dest.isDirectory()||(dest.mode&0o077)!==0)throw Error();
 src=openSync(from,constants.O_RDONLY|constants.O_NOFOLLOW);
 const st=fstatSync(src);
 if(!st.isFile()||(st.mode&0o077)!==0||st.size>16384)throw Error();
 const data=Object.create(null);
 for(const line of readFileSync(src,"utf8").split("\n").filter(Boolean)){
  const i=line.indexOf("=");if(i<1)throw Error();
  const key=line.slice(0,i);if(Object.hasOwn(data,key))throw Error();
  data[key]=line.slice(i+1);
 }
 const web=validateLegalConfig("web",data);
 const worker=validateLegalConfig("worker",{LEGAL_WORKER_SECRET:web.LEGAL_WORKER_SECRET});
 for(const [name,values] of [["consumer-web.json",web],["consumer-worker.json",worker]]){
  const file=join(to,name);
  const fd=openSync(file,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o400);
  created.push(file);
  try{
   writeFileSync(fd,JSON.stringify(values)+"\n");
   fchownSync(fd,1001,65533);fchmodSync(fd,0o400);
  }finally{closeSync(fd)}
 }
 console.log("Initial legal config files provisioned: web and worker; no values emitted");
}catch{
 for(const file of created)try{unlinkSync(file)}catch{/* exact newly created file only */}
 console.error("Legal config provision failed; no values emitted");
 process.exitCode=1;
}finally{if(src!==undefined)closeSync(src)}

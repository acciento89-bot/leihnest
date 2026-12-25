import {loadLegalRuntimeConfig} from "./legal-runtime-config.mjs";
const role=process.env.LEIHNEST_LEGAL_ROLE;
try{
 loadLegalRuntimeConfig(role,"/run/secrets/leihnest-consumer.json");
 console.log("Legal runtime configuration loaded: "+role);
}catch{
 console.error("Legal runtime configuration unavailable or invalid; refusing startup");
 process.exit(78);
}

// Local preview ports share cookies but not web storage. Only exchange
// predefined fixture IDs and owner indexes, never messages or account data.
import { topics } from "./supportTopics";
const owners=["","Demo agent","Asha Rao","Kiran Shah","Meera Patel","Support lead",...Object.values(topics).map(t=>t.queue)];
function key(id:string){
 return /^(samantha|arjun|david|suresh|TKT-890[1-5]|CHAT-SL-10[12]|TKT-DEMO-SL-10[12])$/.test(id) && typeof document!=="undefined" && ["localhost","127.0.0.1"].includes(location.hostname) ? "glc-demo-owner-"+id : "";
}
export function previewOwner(id:string){
 const name=key(id);
 if(!name)return;
 const code=document.cookie.split("; ").find(c=>c.startsWith(name+"="))?.split("=")[1];
 return code===undefined ? undefined : owners[Number(code)];
}
export function publishOwner(id:string,owner:string){
 const name=key(id),index=owners.indexOf(owner);
 if(name && index>=0) document.cookie=name+"="+index+"; Path=/; SameSite=Strict";
}

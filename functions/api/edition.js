// CD_CLAIMS is a separate D1 binding. Never return private codes or accept client-supplied issue details.
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function onRequest({request,env}){
  if(!env.CD_CLAIMS)return reply({error:'offline'},503);
  const db=env.CD_CLAIMS;
  try{
    if(request.method==='GET'){
      const {results}=await db.prepare("SELECT hash,nickname FROM owners WHERE nickname IS NOT NULL").all();
      return reply({names:Object.fromEntries(results.map(r=>[r.hash,r.nickname]))});
    }
    if(request.method!=='POST')return reply({},405);
    const origin=new URL(request.url).origin;
    if(request.headers.get('Origin')!==origin||request.headers.get('Content-Type')!=='application/json')return reply({},403);
    const size=Number(request.headers.get('Content-Length'));
    if(size>1024||!request.body)return reply({},413);
    const reader=request.body.getReader(), bytes=new Uint8Array(1024);
    let used=0;
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      if(used+value.length>bytes.length){await reader.cancel();return reply({},413)}
      bytes.set(value,used);used+=value.length;
    }
    let body;
    try{body=JSON.parse(new TextDecoder().decode(bytes.subarray(0,used)))}catch{return reply({},400)}
    if(!body||body.consent!==true||typeof body.nickname!=='string'||typeof body.key!=='string'||typeof body.hash!=='string')return reply({},400);
    const {hash,key}=body, nickname=body.nickname.trim();
    if(!/^[a-f0-9]{64}$/.test(hash)||!/^K(-[2-9A-HJ-NP-Z]{4}){5}$/.test(key)||!/^[\p{L}\p{N}_.-]{1,24}$/u.test(nickname))return reply({},400);
    const input=new TextEncoder().encode('v3 breaks / cd / 1 / '+hash+'/'+key);
    const proof=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',input)),n=>n.toString(16).padStart(2,'0')).join('');
    const registry=await env.ASSETS.fetch(new Request(origin+'/cds/registry.json'));
    if(!registry.ok)return reply({},503);
    const data=await registry.json();
    if(data.format!=='v3-issued-1'||!data.copies.some(c=>c.hash===hash&&c.claim===proof))return reply({},403);
    const result=await db.prepare('INSERT INTO owners(hash,nickname) VALUES(?,?) ON CONFLICT(hash) DO NOTHING').bind(hash,nickname).run();
    return result.meta.changes===1?reply({ok:true}):reply({},409);
  }catch{return reply({error:'offline'},503)}
}

// Security defaults for the three same-site JSON endpoints.
function protect(response) {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control','no-store');
  headers.set('X-Content-Type-Options','nosniff');
  headers.set('X-Robots-Tag','noindex');
  headers.set('Referrer-Policy','no-referrer');
  headers.set('Cross-Origin-Resource-Policy','same-origin');
  headers.set('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  headers.set('X-Frame-Options','DENY');
  return new Response(response.body,{status:response.status,headers});
}
function deny(status,error,headers={}) {
  return protect(Response.json({ok:false,error},{status,headers}));
}
const routes = new Map([
  ['/api/contact',['POST']],
  ['/api/cd',['GET']],
  ['/api/edition',['GET','POST']]
]);
export async function onRequest({request,next}) {
  try {
    const url=new URL(request.url);
    const path=url.pathname.replace(/\/$/,'');
    const methods=routes.get(path);
    if(!methods)return deny(404,'Not found.');
    if(!methods.includes(request.method))return deny(405,'Method not allowed.',{Allow:methods.join(', ')});
    if(request.method!=='POST')return protect(await next());
    const origin=request.headers.get('origin');
    if(origin!==url.origin)return deny(403,'Open the form on this website and try again.');
    const form=path==='/api/contact';
    const type=(request.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
    if(form?!['multipart/form-data','application/x-www-form-urlencoded'].includes(type):type!=='application/json')
      return deny(415,'Unsupported format.');
    const limit=form?40000:1024;
    if(Number(request.headers.get('content-length'))>limit)return deny(413,'Message is too large.');
    if(!request.body)return deny(400,'Empty request.');
    const reader=request.body.getReader(), data=new Uint8Array(limit);
    let used=0;
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      if(used+value.byteLength>limit){
        reader.cancel().catch(()=>{});
        return deny(413,'Message is too large.');
      }
      data.set(value,used);used+=value.byteLength;
    }
    const headers=new Headers(request.headers);
    headers.delete('content-length');
    headers.delete('transfer-encoding');
    const bounded=new Request(request.url,{method:'POST',headers,body:data.slice(0,used)});
    return protect(await next(bounded));
  }catch{
    return deny(503,'Service unavailable. Please try again later.');
  }
}

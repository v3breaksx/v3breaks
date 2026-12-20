(()=>{
 const $=id=>document.getElementById(id);
 const form=$('owner-claim'), output=$('claim-message');
 let match=null, op=0;
 document.addEventListener('verified-copy',event=>{
   ++op; match=event.detail; form.reset();output.textContent='';form.hidden=!match?.claim;
   $('publish-name').disabled=false;
 });
 form.onsubmit=async e=>{
   e.preventDefault();
   if(!match||!$('permission').checked)return;
   const nickname=$('handle').value.trim(), clean=$('claim-key').value.replace(/[\s-]/g,'').toUpperCase();
   if(!/^[\p{L}\p{N}_.-]{1,24}$/u.test(nickname)){output.textContent='use up to 24 letters, numbers, dots, dashes or underscores.';return}
   if(!/^K[2-9A-HJ-NP-Z]{20}$/.test(clean)){output.textContent='use the K code from your slip.';return}
   const current=++op;
   output.textContent='checking…'; $('publish-name').disabled=true;
   try{
     const response=await fetch('/api/edition',{method:'POST',credentials:'omit',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({hash:match.hash,key:'K-'+clean.slice(1).match(/.{4}/g).join('-'),nickname,consent:true})});
     if(current!==op)return;
     if(response.ok&&(await response.json()).ok){
       if(current!==op)return;
       form.reset();form.hidden=true;output.textContent='added to the collection. thank you <3';
       document.dispatchEvent(new Event('collection-update'));return;
     }
     output.textContent=response.status===409?'already claimed. contact me for changes.':response.status===403?'check the private code on your slip.':'claims are offline. try again later.';
   }catch{if(current===op)output.textContent='couldn’t connect. check the list before trying again.'}
   finally{if(current===op)$('publish-name').disabled=false;}
 };
})();

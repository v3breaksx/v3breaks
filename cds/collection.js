(() => {
  const box=document.querySelector('#collection'), list=document.querySelector('#ten');
  const status=document.querySelector('#records');
  let done=false;
  document.addEventListener("collection-update",()=>{done=false;box.open=true;box.ontoggle()});
  box.ontoggle=async()=>{
    if(!box.open||done)return;
    done=true;
    try{
      const data=await fetch('/cds/registry.json',{cache:'no-store'}).then(r=>r.json());
      if(data.format!=='v3-issued-1'||!Array.isArray(data.copies))throw Error();
      const names=await fetch('/api/edition',{cache:'no-store'}).then(r=>r.json()).then(v=>v.names).catch(()=>null);
      list.replaceChildren();
      for(let number=1;number<=10;number++){
        const c=data.copies.find(row=>row.number===number);
        const row=document.createElement('li'), num=document.createElement('i'), label=document.createElement('span');
        num.textContent=String(number).padStart(2,'0');
        label.textContent=c?(names?.[c.hash]||'issued'):'not issued';
        row.append(num,label);
        if(c){
          const date=document.createElement('time');
          date.dateTime=c.date;
          date.textContent=new Date(c.date+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric', month:'short',year:'numeric'});
          row.append(date);
        }else row.className='pending';
        list.append(row);
      }
      status.textContent='nicknames are optional. only the owner can ask to be listed.';
    }catch{done=false;status.textContent='couldn’t load the list. close and reopen to retry.'}
  };
})();

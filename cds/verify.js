(() => {
const title = 'Sentiment d’irréalité';
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
function normalize(value) {
  const clean = String(value).trim().toUpperCase().replace(/[\s-]/g,'');
  if (!/^V3[2-9A-HJ-NP-Z]{16}$/.test(clean)) return '';
  return 'V3-' + clean.slice(2).match(/.{4}/g).join('-');
}
async function fingerprint(code) {
  if (!globalThis.crypto?.subtle) throw Error('Open the page in an up-to-date browser over HTTPS or as a downloaded HTML file.');
  const bytes = new TextEncoder().encode('v3 breaks / cd / 1 / ' + code);
  const buffer = await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(buffer), n=>n.toString(16).padStart(2,'0')).join('');
}
function validDate(s) {
  return typeof s === 'string' && /^20\d\d-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;
}
function validateRegistry(r) {
  if (r?.format !== 'v3-issued-1' || !Array.isArray(r.copies) || r.copies.length > 10) throw Error('Use registry.json exported by the CD manager.');
  const numbers = new Set(), hashes = new Set();
  for (const c of r.copies) {
    if (!c || !Number.isInteger(c.number) || c.number<1 || c.number>10 || numbers.has(c.number) || !validDate(c.date) || !/^[0-9a-f]{64}$/.test(c.hash) || hashes.has(c.hash)) throw Error('The CD records could not be read.');
    numbers.add(c.number); hashes.add(c.hash);
  }
  return r;
}
async function findCopy(registry, raw) {
  const code = normalize(raw);
  if (!code) return null;
  const hash = await fingerprint(code);
  return validateRegistry(registry).copies.find(c => c.hash === hash) || null;
}
const form = document.getElementById('serial-form');
const field = document.getElementById('serial');
const output = document.getElementById('result');


let local = null;
let revision = 0;
const saveCopy = document.getElementById('save-certificate');
saveCopy.onclick = () => {
  if(saveCopy.hidden || output.dataset.issued !== 'yes') return;
  document.body.classList.add('print-copy');
  window.print();
};
window.addEventListener('afterprint',()=>document.body.classList.remove('print-copy'));
const notifyCopy = detail=>document.dispatchEvent(new CustomEvent("verified-copy",{detail}));
const clear = () => { notifyCopy(null); ++revision; saveCopy.hidden=true;output.dataset.issued='no'; output.replaceChildren(); };
field.oninput = clear;
function result(lines) {
  saveCopy.hidden = lines.length !== 4;
  output.dataset.issued = saveCopy.hidden ? 'no' : 'yes';
  output.replaceChildren();
  lines.forEach((s,i)=>{
    const line=document.createElement('p');
    line.textContent=s;
    if(!i) line.className='micro blue';
    output.append(line);
  });
}
async function lookup() {
  notifyCopy(null);
  const op = ++revision;
  const code = normalize(field.value);
  if (!code) { result(['Check the format','Use V3 and four groups of four characters.']); return; }
  result(['Checking…']);
  try {
    let list=local;
    if (!list) {
      const response=await fetch('/cds/registry.json',{cache:'no-store',credentials:'omit'});
      if(response.status===404) {
        if(op===revision) result(['Check unavailable','The CD registry is not online yet.']);
        return;
      }
      if(!response.ok) throw Error('Unavailable');
      list=validateRegistry(await response.json());
    }
    const match=await findCopy(list,code);
    if(op!==revision) return;
    if(!match) {
      result(list.copies.length ? ['No match','Check the serial. If it looks right, contact me.'] : ['No copies issued yet','Try again after the first copies ship.']);
      return;
    }
    notifyCopy(match);
    result(['v3 breaks / certificate of issue',title+' - first edition',
      'Copy '+String(match.number).padStart(2,'0')+' of 10',
      'Issued '+new Date(match.date+'T00:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'})]);
  } catch {
    if(op===revision) result(['Check unavailable','Couldn’t load the records. Try again later.']);
  }
}
form.onsubmit = e=>{e.preventDefault();lookup();};

})();
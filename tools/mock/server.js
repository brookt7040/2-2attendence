// Runs Code.gs against a fake SpreadsheetApp so the real backend logic is exercised.
const http = require('http'), fs = require('fs'), vm = require('vm');
const sheets = {}; const driveFiles = {};
const props = {}; const cacheStore = {};
function mkSheet(name){
  const d = []; // 2D array, row-major, 1-indexed via helpers
  const sh = {
    name, d,
    getLastRow(){ let n = d.length; while (n > 0 && d[n-1].every(v => v === '' || v == null)) n--; return n; },
    getRange(r, c, nr = 1, nc = 1){
      return {
        getValues(){ const out=[]; for(let i=0;i<nr;i++){ const row=[]; for(let j=0;j<nc;j++) { let v=(d[r-1+i]||[])[c-1+j] ?? ''; if(typeof v==='string'&&v.startsWith("'")) v=v.slice(1); row.push(v); } out.push(row);} return out; },
        getDisplayValues(){ return this.getValues().map(r=>r.map(v=>String(v))); },
        setValues(vals){ vals.forEach((row,i)=>{ d[r-1+i] = d[r-1+i] || []; row.forEach((v,j)=> d[r-1+i][c-1+j] = v instanceof Date ? v.toISOString() : v); }); },
        clearContent(){ for(let i=0;i<nr;i++){ if(d[r-1+i]) for(let j=0;j<nc;j++) d[r-1+i][c-1+j]=''; } },
        setValue(v){ d[r-1]=d[r-1]||[]; d[r-1][c-1]=v; },
        setNumberFormat(){ return this; }
      };
    },
    getLastColumn(){ return d.reduce((m,r)=>Math.max(m,(r||[]).length),0); },
    deleteRows(r, n){ d.splice(r-1, n); },
    appendRow(row){ const n = this.getLastRow(); d[n] = row.map(v => v instanceof Date ? v.toISOString() : v); }
  };
  return sh;
}
const ctx = {
  SpreadsheetApp:{ getActive:()=>({ getSheetByName:n=>sheets[n]||null, insertSheet:n=>(sheets[n]=mkSheet(n)), deleteSheet:sh=>{ delete sheets[sh.name]; } }) },
  PropertiesService:{ getScriptProperties:()=>({ getProperty:k=>props[k]??null, setProperty:(k,v)=>{props[k]=v;}, deleteProperty:k=>{delete props[k];}, getProperties:()=>({...props}), getKeys:()=>Object.keys(props), setProperties:(o)=>{ Object.assign(props,o); } }) },
  Utilities:{ sleep:ms=>{}, Charset:{UTF_8:'utf8'}, base64Encode:(t)=>Buffer.from(String(t),'utf8').toString('base64'), base64Decode:b=>[...Buffer.from(b,'base64')], newBlob:(bytes,type,name)=>({bytes,type,name,getDataAsString:()=>Buffer.from(bytes.map(x=>x<0?x+256:x)).toString('utf8')}), getUuid:()=>require('crypto').randomUUID(), DigestAlgorithm:{SHA_256:'sha256'},
    computeDigest:(alg,txt)=>[...require('crypto').createHash('sha256').update(txt,'utf8').digest()].map(b=>b>127?b-256:b),
    formatDate:(d,tz,f)=>{ const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).map(x=>[x.type,x.value])); if(f==='u'){ const wd=new Intl.DateTimeFormat('en-US',{timeZone:tz,weekday:'short'}).format(d); return String(['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(wd)+1); } if(f.includes("'T'")) return `${p.year}-${p.month}-${p.day}T00:00:00`; return f.replace('yyyy',p.year).replace('MM',p.month).replace('dd',p.day).replace('HH',p.hour).replace('mm',p.minute); } },
  DriveApp:{ Access:{ANYONE_WITH_LINK:1}, Permission:{VIEW:1}, getFoldersByName:()=>({ hasNext:()=>false }), createFolder:()=>({ createFile:(b)=>{ const id='f'+Math.random().toString(36).slice(2,8); driveFiles[id]=b; return { getId:()=>id, setSharing(){} }; } }) },
  CacheService:{ getScriptCache:()=>({ get:k=>cacheStore[k]??null, put:(k,v)=>{cacheStore[k]=v;}, remove:k=>{delete cacheStore[k];}, removeAll:a=>a.forEach(k=>{delete cacheStore[k];}), getAll:a=>{const o={}; a.forEach(k=>{ if(k in cacheStore) o[k]=cacheStore[k]; }); return o;}, putAll:(o)=>{ Object.assign(cacheStore,o); } }) },
  LockService:{ getScriptLock:()=>({ waitLock(){}, releaseLock(){}, hasLock(){ return false; }, tryLock(){ return true; } }), getDocumentLock:()=>({ waitLock(){}, releaseLock(){}, hasLock(){ return false; } }) },
  ContentService:{ MimeType:{JSON:'json'}, createTextOutput:t=>({ t, setMimeType(){ return this; } }) },
  Logger:{ log:m=>console.log('LOG', m) },
  JSON, Date, String, Number, Object, Math, console
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.env.CODE_GS || require('path').join(__dirname, '../../apps-script/Code.gs'),'utf8'), ctx);
http.createServer((req,res)=>{
  const u = new URL(req.url, 'http://x');
  const h = {'Access-Control-Allow-Origin':'*','Content-Type':'application/json'};
  if (u.pathname === '/__sheets'){ res.writeHead(200,h); return res.end(JSON.stringify({sheets:Object.fromEntries(Object.entries(sheets).map(([k,v])=>[k,v.d])),props})); }
  if (u.pathname === '/__fn'){ ctx.__r = null; vm.runInContext(u.searchParams.get('name') + '()', ctx); res.writeHead(200,h); return res.end('{"ok":true}'); }
  if (u.pathname === '/__load' && req.method === 'POST'){ let b=''; req.on('data',c=>b+=c); req.on('end',()=>{ const j=JSON.parse(b); Object.keys(sheets).forEach(k=>delete sheets[k]); Object.entries(j.sheets).forEach(([k,d])=>{ const sh=mkSheet(k); d.forEach((r,i)=>sh.d[i]=r); sheets[k]=sh; }); res.writeHead(200,h); res.end('{"ok":true}'); }); return; }
  if (u.pathname === '/__time'){ const off = Number(u.searchParams.get('off')||0); const R=Date; class FD extends R { constructor(...a){ if(a.length) super(...a); else super(R.now()+off); } static now(){ return R.now()+off; } } ctx.Date = off ? FD : R; res.writeHead(200,h); return res.end('{}'); }
  if (u.pathname === '/__eval'){ let r; try { r = vm.runInContext(u.searchParams.get('code'), ctx); } catch(e){ r = {err:String(e)}; } res.writeHead(200,h); return res.end(JSON.stringify(r===undefined?null:r)); }
  if (u.pathname === '/__notice'){ sheets['알림'].d[1]=[u.searchParams.get('t')]; res.writeHead(200,h); return res.end('{}'); }
  if (req.method === 'GET'){ const o = ctx.doGet({ parameter:Object.fromEntries(u.searchParams) }); let t=o.t; if(process.env.OLD){ const j=JSON.parse(t); delete j.closing; delete j.api; t=JSON.stringify(j);} res.writeHead(200,h); return res.end(t); }
  let body=''; req.on('data',c=>body+=c); req.on('end',()=>{ const o = ctx.doPost({ postData:{ contents:body } }); res.writeHead(200,h); res.end(o.t); });
}).listen(Number(process.env.PORT || 8765), ()=>console.log('mock up'));

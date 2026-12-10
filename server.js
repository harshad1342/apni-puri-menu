const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {STAFF_PIN,STALL_CODE}=process.env;
if(!STAFF_PIN||!STALL_CODE){console.error('Set STAFF_PIN and STALL_CODE (see README).');process.exit(1);}
const PIN_STAMP=process.env.PIN_FOR_STAMP==='true';
const GAP=Number(process.env.GAP_HOURS??12)*36e5, GOAL=10;
const DIR=process.env.DATA_DIR||path.join(__dirname,'data'), FILE=path.join(DIR,'db.json');
fs.mkdirSync(DIR,{recursive:true});
const db=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE)):{users:{},sessions:{}};
const save=()=>{fs.writeFileSync(FILE+'.tmp',JSON.stringify(db));fs.renameSync(FILE+'.tmp',FILE);};
const hash=(p,s)=>crypto.scryptSync(p,s,32).toString('hex');
const tries={};
function limit(key){const n=Date.now(),t=(tries[key]||[]).filter(x=>n-x<9e5);if(t.length>=5)throw [429,'Too many wrong tries. Wait 15 minutes.'];tries[key]=t;return ()=>t.push(n);}
function staff(pin,phone){const fail=limit('staff:'+phone);if(pin!==STAFF_PIN){fail();throw [403,'Wrong staff PIN.'];}}
const view=u=>({name:u.name,stamps:u.stamps,goal:GOAL,free:u.redeemed,needPin:PIN_STAMP});
function api(route,b,req,res){
  const sid=(req.headers.cookie||'').match(/sid=([a-f0-9]{64})/)?.[1];
  const login=phone=>{const id=crypto.randomBytes(32).toString('hex');db.sessions[id]=phone;save();
    const secure=req.headers['x-forwarded-proto']==='https'?'; Secure':'';
    res.setHeader('Set-Cookie',`sid=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=15552000${secure}`);};
  if(route==='register'||route==='login'){
    const phone=String(b.phone||''),pin=String(b.pin||'');
    if(!/^[6-9]\d{9}$/.test(phone))throw [400,'Enter a 10-digit mobile number.'];
    if(!/^\d{4,6}$/.test(pin))throw [400,'PIN must be 4 to 6 digits.'];
    let u=db.users[phone];
    if(route==='register'){
      const name=String(b.name||'').trim().slice(0,40);
      if(!name)throw [400,'Enter your name.'];
      if(u)throw [409,'This number is already registered. Log in instead.'];
      const salt=crypto.randomBytes(16).toString('hex');
      u=db.users[phone]={name,salt,hash:hash(pin,salt),stamps:0,last:0,redeemed:0};
    }else{
      const fail=limit('login:'+phone);
      if(!u||hash(pin,u.salt)!==u.hash){fail();throw [401,'Wrong number or PIN.'];}
    }
    login(phone);return view(u);
  }
  const phone=db.sessions[sid],u=db.users[phone];
  if(!u)throw [401,'Please log in.'];
  if(route==='me')return view(u);
  if(route==='logout'){delete db.sessions[sid];save();return {};}
  if(route==='stamp'){
    if(b.code!==STALL_CODE)throw [403,'Scan the QR code at the stall.'];
    if(u.stamps>=GOAL)throw [409,'Card is full. Claim your free plate first.'];
    if(Date.now()-u.last<GAP)throw [409,'You already got a stamp for this visit.'];
    if(PIN_STAMP)staff(b.staffPin,phone);
    u.stamps++;u.last=Date.now();save();return view(u);
  }
  if(route==='redeem'){
    if(u.stamps<GOAL)throw [409,'You need 10 stamps first.'];
    staff(b.staffPin,phone);u.stamps=0;u.redeemed++;save();return view(u);
  }
  throw [404,'Not found.'];
}
const pages={'/':'index.html','/index.html':'index.html','/loyalty.html':'loyalty.html','/poster.html':'poster.html'};
http.createServer((req,res)=>{
  const url=req.url.split('?')[0];
  const send=(code,body)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body));};
  if(url.startsWith('/api/')){
    // JSON-only POSTs block cross-site form submissions
    if(req.method!=='POST'||!String(req.headers['content-type']).startsWith('application/json'))return send(405,{error:'Use JSON POST.'});
    let raw='';
    req.on('data',d=>{raw+=d;if(raw.length>2000)req.destroy();});
    req.on('end',()=>{try{send(200,api(url.slice(5),JSON.parse(raw||'{}')||{},req,res));}
      catch(e){if(Array.isArray(e))send(e[0],{error:e[1]});else send(400,{error:'Bad request.'});}});
    return;
  }
  if(!Object.hasOwn(pages,url)){res.writeHead(404);return res.end('Not found');}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
  fs.createReadStream(path.join(__dirname,'public',pages[url])).pipe(res);
}).listen(process.env.PORT || 3000, '0.0.0.0', () => {
  console.log('Apni Puri server running on port ' + (process.env.PORT || 3000));
});
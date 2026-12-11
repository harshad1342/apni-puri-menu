require('dns').setServers(['8.8.8.8', '8.8.4.4']);
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {MongoClient}=require('mongodb');
try{process.loadEnvFile(path.join(__dirname,'.env'));}catch{} // hosts set variables directly
const {STAFF_PIN,STALL_CODE,ADMIN_PIN,MONGODB_URI}=process.env;
if(!STAFF_PIN||!STALL_CODE||!MONGODB_URI){console.error('Set MONGODB_URI, STAFF_PIN and STALL_CODE (see .env.example).');process.exit(1);}
const PIN_STAMP=process.env.PIN_FOR_STAMP==='true';
const GAP=Number(process.env.GAP_HOURS??12)*36e5, GOAL=10;
let users,sessions,visits,payments;
async function counter(route,b){
  staff(b.staffPin,'counter');
  const id=String(b.id||'');
  if(!/^[\w-]{8,40}$/.test(id))throw [400,'Bad entry.'];
  if(route==='void'){await payments.updateOne({_id:id},{$set:{void:true}});return {};}
  const amount=Number(b.amount);
  if(!['cash','upi'].includes(b.mode))throw [400,'Choose cash or online.'];
  if(!Number.isInteger(amount)||amount<1||amount>100000)throw [400,'Enter an amount in whole rupees.'];
  // the id comes from the page, so a retried tap is saved only once
  try{await payments.insertOne({_id:id,amount,mode:b.mode,at:new Date(),atIST:ist()});}catch(e){if(e.code!==11000)throw e;}
  return {amount};
}
async function payReport(b){
  const fail=limit('admin');
  if(!ADMIN_PIN||b.adminPin!==ADMIN_PIN){fail();throw [403,'Wrong owner PIN.'];}
  const day=v=>/^\d{4}-\d\d-\d\d$/.test(v)?Date.parse(v+'T00:00:00+05:30'):NaN;
  const from=day(b.from),to=day(b.to);
  if(!(from<=to))throw [400,'Choose a start date on or before the end date.'];
  const rows=await payments.find({void:{$ne:true},at:{$gte:new Date(from),$lt:new Date(to+864e5)}},{projection:{_id:0,amount:1,mode:1,at:1}}).sort({at:1}).limit(50001).toArray();
  if(rows.length>50000)throw [400,'Too many entries. Choose a shorter date range.'];
  return {rows};
}
async function report(){
  const out={sales:{},cards:{}};
  for(const [name,format] of [['day','%Y-%m-%d'],['month','%Y-%m'],['year','%Y']]){
    const k=date=>({$dateToString:{format,date,timezone:'Asia/Kolkata'}});
    out.sales[name]=await payments.aggregate([{$match:{void:{$ne:true}}},{$group:{_id:{k:k('$at'),mode:'$mode'},n:{$sum:'$amount'}}}]).toArray();
    out.cards[name]=await users.aggregate([{$group:{_id:k({$ifNull:['$createdAt',{$toDate:'$_id'}]}),n:{$sum:1}}}]).toArray();
  }
  return out;
}
const RESET_STAFF=process.env.RESET_NEEDS_STAFF!=='false';
// MongoDB always stores Date in UTC, so a readable Indian time is saved beside it
const ist=(d=new Date())=>new Date(+d+19800000).toISOString().replace('T',' ').slice(0,19)+' IST';
const log=(u,type)=>visits.insertOne({phone:u.phone,name:u.name,type,at:new Date(),atIST:ist()});
const hash=(p,s)=>crypto.scryptSync(p,s,32).toString('hex');
const tries={};
function limit(key,max=5){const n=Date.now(),t=(tries[key]||[]).filter(x=>n-x<9e5);if(t.length>=max)throw [429,'Too many wrong tries. Wait 15 minutes.'];tries[key]=t;return ()=>t.push(n);}
function staff(pin,phone){const one=limit('staff:'+phone),all=limit('staff',30);if(pin!==STAFF_PIN){one();all();throw [403,'Wrong staff PIN.'];}}
const sha=t=>crypto.createHash('sha256').update(t).digest('hex');
const newPin=p=>{const salt=crypto.randomBytes(16).toString('hex');return {salt,hash:hash(p,salt)};};
const checkPhone=p=>{if(!/^[6-9]\d{9}$/.test(p))throw [400,'Enter a 10-digit mobile number.'];};
const checkPin=p=>{if(!/^\d{4,6}$/.test(p))throw [400,'PIN must be 4 to 6 digits.'];};
async function admin(b){
  const fail=limit('admin');
  if(!ADMIN_PIN||b.adminPin!==ADMIN_PIN){fail();throw [403,'Wrong owner PIN.'];}
  const phone=String(b.phone||'');
  if(b.newPin){
    checkPhone(phone);checkPin(String(b.newPin));
    const r=await users.updateOne({phone},{$set:newPin(String(b.newPin))});
    if(!r.matchedCount)throw [404,'No customer with this number.'];
    await sessions.deleteMany({phone});
  }
  const [total,ready,active,sum,list,history]=await Promise.all([
    users.countDocuments(),
    users.countDocuments({$expr:{$gt:['$completed','$redeemed']}}),
    users.countDocuments({last:{$gte:Date.now()-30*864e5}}),
    users.aggregate([{$group:{_id:null,n:{$sum:'$redeemed'}}}]).toArray(),
    users.find(phone?{phone}:{},{projection:{_id:0,salt:0,hash:0}}).sort({last:-1}).limit(200).toArray(),
    phone?visits.find({phone},{projection:{_id:0}}).sort({at:-1}).limit(50).toArray():[]
  ]);
  return {total,ready,active,plates:sum[0]?.n||0,list,history,report:await report()};
}
const view=u=>({name:u.name,stamps:u.stamps,goal:GOAL,completed:u.completed||0,free:(u.completed||0)-u.redeemed,needPin:PIN_STAMP});
async function api(route,b,req,res){
  if(route==='admin')return admin(b);
  if(route==='payreport')return payReport(b);
  if(['sale','void'].includes(route))return counter(route,b);
  const sid=(req.headers.cookie||'').match(/sid=([a-f0-9]{64})/)?.[1];
  if(route==='register'||route==='login'||route==='reset'){
    const phone=String(b.phone||''),pin=String(b.pin||'');
    checkPhone(phone);checkPin(pin);
    let u;
    if(route==='register'){
      const name=String(b.name||'').trim().slice(0,40);
      if(!name)throw [400,'Enter your name.'];
      u={phone,name,...newPin(pin),stamps:0,last:0,redeemed:0,completed:0,visits:0,createdAt:new Date(),createdAtIST:ist()};
      try{await users.insertOne(u);}
      catch(e){if(e.code===11000)throw [409,'This number is already registered. Log in instead.'];throw e;}
    }else if(route==='reset'){
      if(RESET_STAFF)staff(b.staffPin,phone);
      u=await users.findOneAndUpdate({phone},{$set:newPin(pin)},{returnDocument:'after'});
      if(!u)throw [404,'No card for this number. Register instead.'];
      await sessions.deleteMany({phone});delete tries['login:'+phone];
    }else{
      u=await users.findOne({phone});
      // no await between the limit check and the failure count, so parallel guesses can't slip past
      const fail=limit('login:'+phone);
      if(!u||hash(pin,u.salt)!==u.hash){fail();throw [401,'Wrong number or PIN.'];}
    }
    await users.updateOne({phone},{$set:{lastLogin:new Date(),lastLoginIST:ist()}});
    await log(u,route);
    const id=crypto.randomBytes(32).toString('hex');
    await sessions.insertOne({_id:sha(id),phone,expires:new Date(Date.now()+15552e6)});
    const secure=req.headers['x-forwarded-proto']==='https'?'; Secure':'';
    res.setHeader('Set-Cookie',`sid=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=15552000${secure}`);
    return view(u);
  }
  const session=sid&&await sessions.findOne({_id:sha(sid),expires:{$gt:new Date()}});
  const u=session&&await users.findOne({phone:session.phone});
  if(!u)throw [401,'Please log in.'];
  const {phone}=u;
  if(route==='me')return view(u);
  if(route==='logout'){await sessions.deleteOne({_id:sha(sid)});return {};}
  const update=(filter,change)=>users.findOneAndUpdate({phone,...filter},change,{returnDocument:'after'});
  if(route==='stamp'){
    if(b.code!==STALL_CODE)throw [403,'Scan the QR code at the stall.'];
    if(Date.now()-u.last<GAP)throw [409,'Already stamped for this visit. Next stamp after '+new Date(u.last+GAP).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})+'.'];
    if(PIN_STAMP)staff(b.staffPin,phone);
    const completedNow=u.stamps+1>=GOAL;
    // stamps and last in the filter so two quick scans add only one stamp
    const next=await update({stamps:u.stamps,last:u.last},{$set:{stamps:completedNow?0:u.stamps+1,last:Date.now(),lastScanIST:ist()},$inc:{visits:1,completed:completedNow?1:0}});
    if(!next)throw [409,'You already got a stamp for this visit.'];
    await log(u,'scan');
    return {...view(next),completedNow};
  }
  if(route==='redeem'){
    if((u.completed||0)<=u.redeemed)throw [409,'No free plate to claim yet.'];
    staff(b.staffPin,phone);
    const next=await update({redeemed:u.redeemed},{$inc:{redeemed:1}});
    if(!next)throw [409,'Free plate already claimed.'];
    await log(u,'free plate');
    return view(next);
  }
  throw [404,'Not found.'];
}
const pages={'/':'index.html','/index.html':'index.html','/loyalty.html':'loyalty.html','/poster.html':'poster.html','/admin.html':'admin.html'};
const server=http.createServer((req,res)=>{
  const url=req.url.split('?')[0];
  const send=(code,body)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body));};
  if(url.startsWith('/api/')){
    // JSON-only POSTs block cross-site form submissions
    if(req.method!=='POST'||!String(req.headers['content-type']).startsWith('application/json'))return send(405,{error:'Use JSON POST.'});
    let raw='';
    req.on('data',d=>{raw+=d;if(raw.length>2000)req.destroy();});
    req.on('end',async()=>{
      let body;
      try{body=JSON.parse(raw||'{}')||{};}catch{return send(400,{error:'Bad request.'});}
      try{send(200,await api(url.slice(5),body,req,res));}
      catch(e){if(Array.isArray(e))return send(e[0],{error:e[1]});console.error(e);send(500,{error:'Server problem. Try again.'});}
    });
    return;
  }
  if(!Object.hasOwn(pages,url)){res.writeHead(404);return res.end('Not found');}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
  fs.createReadStream(path.join(__dirname,'public',pages[url])).pipe(res);
});

(async()=>{
  const client=new MongoClient(MONGODB_URI);
  await client.connect();
  const db=client.db(process.env.DB_NAME||'apnipuri');
  users=db.collection('users');sessions=db.collection('sessions');
  visits=db.collection('visits');payments=db.collection('payments');
  await users.createIndex({phone:1},{unique:true});
  await visits.createIndex({phone:1,at:-1});
  await payments.createIndex({at:1});
  // fill Indian time on records saved earlier
  await users.updateMany({createdAt:{$exists:false}},[{$set:{createdAt:{$toDate:'$_id'}}}]);
  for(const [col,from,to] of [[users,'createdAt','createdAtIST'],[users,'lastLogin','lastLoginIST'],[visits,'at','atIST'],[payments,'at','atIST']])
    await col.updateMany({[from]:{$exists:true},[to]:{$exists:false}},[{$set:{[to]:{$dateToString:{date:'$'+from,format:'%Y-%m-%d %H:%M:%S IST',timezone:'Asia/Kolkata'}}}}]);
  await users.updateMany({last:{$gt:0},lastScanIST:{$exists:false}},[{$set:{lastScanIST:{$dateToString:{date:{$toDate:'$last'},format:'%Y-%m-%d %H:%M:%S IST',timezone:'Asia/Kolkata'}}}}]);
  // upgrade customers saved by the earlier version
  await users.updateMany({completed:{$exists:false}},[{$set:{completed:{$ifNull:['$redeemed',0]},visits:{$add:[{$multiply:[{$ifNull:['$redeemed',0]},10]},'$stamps']}}}]);
  await users.updateMany({stamps:{$gte:GOAL}},{$set:{stamps:0},$inc:{completed:1}});
  await sessions.createIndex({expires:1},{expireAfterSeconds:0});
  server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Apni Puri server running on port '+(process.env.PORT||3000)));
})().catch(e=>{console.error('MongoDB connection failed:',e.message);process.exit(1);});

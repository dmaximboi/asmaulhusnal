const { attach } = require('./_http.cjs');
const { corsHeaders } = require('./_cors.js');
const { getCivicEnvironment } = require('./_civic-env.js');
const { createPublicKey, verify } = require('node:crypto');

const jwksCache = new Map();
async function verifyUser(event, env) {
  const auth=(event.headers||{}).authorization||(event.headers||{}).Authorization||'';
  const match=/^Bearer\s+([A-Za-z0-9._~-]+)$/i.exec(auth);
  if(!match||!env.authUrl||!env.jwksUrl)return null;
  const parts=match[1].split('.');if(parts.length!==3)return null;
  let header,payload;
  try{header=JSON.parse(Buffer.from(parts[0],'base64url').toString());payload=JSON.parse(Buffer.from(parts[1],'base64url').toString());}catch(_){return null;}
  const issuer=new URL(env.authUrl).origin,now=Math.floor(Date.now()/1000);
  if(header.alg!=='EdDSA'||typeof header.kid!=='string'||!payload.sub||payload.role!=='authenticated'||payload.iss!==issuer||payload.aud!==issuer||!Number.isFinite(payload.exp)||payload.exp<=now)return null;
  let cached=jwksCache.get(env.jwksUrl);
  if(!cached||Date.now()-cached.at>300000){
    const response=await fetch(env.jwksUrl,{headers:{Accept:'application/json'}});
    if(!response.ok)throw new Error('JWKS unavailable');
    const body=await response.json();if(!Array.isArray(body.keys))throw new Error('Invalid JWKS');
    cached={body,at:Date.now()};jwksCache.set(env.jwksUrl,cached);
  }
  const key=cached.body.keys.find(k=>k.kid===header.kid&&k.kty==='OKP'&&k.crv==='Ed25519');
  if(!key)return null;
  try{return verify(null,Buffer.from(parts[0]+'.'+parts[1]),createPublicKey({key,format:'jwk'}),Buffer.from(parts[2],'base64url'))?payload:null;}catch(_){return null;}
}
async function sqlClient(url){const {neon}=await import('@neondatabase/serverless');return neon(url);}
function json(statusCode,headers,body){return{statusCode,headers,body:JSON.stringify(body)};}

let firebaseTokenCache=null;
async function firebaseAccessToken(){
  if(firebaseTokenCache&&firebaseTokenCache.expiresAt>Date.now()+60000)return firebaseTokenCache;
  let account;
  try{account=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON||'');}catch(_){throw new Error('Firebase service-account JSON is invalid.');}
  if(!account||!account.client_email||!account.private_key||!account.project_id)throw new Error('Firebase service-account credentials are incomplete.');
  const now=Math.floor(Date.now()/1000);
  const enc=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
  const unsigned=enc({alg:'RS256',typ:'JWT'})+'.'+enc({iss:account.client_email,scope:'https://www.googleapis.com/auth/firebase.messaging',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
  const {sign}=require('node:crypto');
  const signature=sign('RSA-SHA256',Buffer.from(unsigned),account.private_key).toString('base64url');
  const assertion=unsigned+'.'+signature;
  const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})});
  const body=await response.json().catch(()=>({}));
  if(!response.ok||!body.access_token)throw new Error('Firebase OAuth token exchange failed.');
  firebaseTokenCache={token:body.access_token,projectId:account.project_id,expiresAt:Date.now()+Math.max(300,Number(body.expires_in)||3600)*1000};
  return firebaseTokenCache;
}
async function dispatchFcmQueued(sql){
  const batch=await sql`select queue_id as id,recipient_user_id,payload,token
    from public.civic_claim_fcm_push_queue(100)`;
  if(!batch.length)return {processed:0,sent:0,failed:0};
  const auth=await firebaseAccessToken();let sent=0,failed=0;
  const deliver=async row=>{
    try{
      const response=await fetch('https://fcm.googleapis.com/v1/projects/'+encodeURIComponent(auth.projectId)+'/messages:send',{
        method:'POST',headers:{Authorization:'Bearer '+auth.token,'Content-Type':'application/json'},
        body:JSON.stringify({message:{token:row.token,notification:{title:String(row.payload.title||'Civic nearby update').slice(0,80),body:String(row.payload.body||'A new listing is available near you.').slice(0,180)},data:{url:row.payload.url==='/civic'?'/civic.html':String(row.payload.url||'/civic.html'),tag:String(row.payload.tag||'civic-nearby')}}})
      });
      const result=await response.json().catch(()=>({}));
      if(!response.ok){
        const detail=JSON.stringify(result).slice(0,300);
        if(response.status===404||/UNREGISTERED|NOT_FOUND/.test(detail))await sql`delete from public.civic_fcm_tokens where token=${row.token}`;
        throw new Error('FCM send failed ('+response.status+'): '+detail);
      }
      await sql`update public.civic_push_queue set fcm_delivered_at=now(),fcm_locked_at=null,fcm_attempts=fcm_attempts+1 where id=${row.id}`;
      sent++;
    }catch(err){
      await sql`update public.civic_push_queue set fcm_attempts=fcm_attempts+1,fcm_locked_at=null,fcm_last_error=${String(err&&err.message||'FCM delivery failed').slice(0,300)} where id=${row.id}`;
      failed++;
    }
  };
  for(let offset=0;offset<batch.length;offset+=10)await Promise.all(batch.slice(offset,offset+10).map(deliver));
  return {processed:batch.length,sent,failed};
}
async function dispatchQueued(sql,headers){
  let web={processed:0,sent:0,failed:0};
  if(process.env.CIVIC_VAPID_PUBLIC_KEY&&process.env.CIVIC_VAPID_PRIVATE_KEY&&process.env.CIVIC_VAPID_SUBJECT){
    let webpush;try{webpush=require('web-push');}catch(_){return json(503,headers,{error:'The web-push package is not installed.'});}
    webpush.setVapidDetails(process.env.CIVIC_VAPID_SUBJECT,process.env.CIVIC_VAPID_PUBLIC_KEY,process.env.CIVIC_VAPID_PRIVATE_KEY);
    const batch=await sql`select queue_id as id,recipient_user_id,payload,subscription_id,subscription from public.civic_claim_push_queue(100)`;
    web={processed:batch.length,sent:0,failed:0};
    for(const row of batch){
      try{
        await webpush.sendNotification(row.subscription,JSON.stringify(row.payload),{TTL:86400});
        await sql`update public.civic_push_queue set delivered_at=now(),locked_at=null,attempts=attempts+1,last_error=null where id=${row.id}`;
        web.sent++;
      }catch(err){
        const code=Number(err&&err.statusCode||0);
        if(code===404||code===410)await sql`delete from public.civic_push_subscriptions where id=${row.subscription_id}`;
        await sql`update public.civic_push_queue set attempts=attempts+1,locked_at=null,last_error=${String(err&&err.message||'Push delivery failed').slice(0,300)} where id=${row.id}`;
        web.failed++;
      }
    }
  }
  let fcm={processed:0,sent:0,failed:0};
  if(process.env.FIREBASE_SERVICE_ACCOUNT_JSON){
    try{fcm=await dispatchFcmQueued(sql);}catch(err){return json(503,headers,{web,fcmError:String(err&&err.message||'FCM unavailable').slice(0,240)});}
  }
  return json(200,headers,{web,fcm});
}

async function handler(event){
  const headers=corsHeaders(event,{'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8'});
  if(event.httpMethod==='OPTIONS')return{statusCode:204,headers,body:''};
  if(!['GET','POST'].includes(event.httpMethod))return json(405,headers,{error:'Method not allowed'});
  const env=getCivicEnvironment(event);
  if(!env.databaseUrl)return json(503,headers,{error:'Civic notifications are not configured.'});
  const sql=await sqlClient(env.databaseUrl);
  const cronSecrets=[process.env.CIVIC_PUSH_CRON_SECRET,process.env.CRON_SECRET].filter(Boolean);
  const authHeader=(event.headers||{}).authorization||(event.headers||{}).Authorization||'';
  const cronAuthorised=cronSecrets.some(secret=>authHeader==='Bearer '+secret);
  if(event.httpMethod==='GET'&&cronAuthorised)return dispatchQueued(sql,headers);
  if(event.httpMethod==='GET'){
    let user;try{user=await verifyUser(event,env);}catch(_){return json(503,headers,{error:'Could not verify account.'});}
    if(!user)return json(401,headers,{error:'Sign in to manage nearby notifications.'});
    const rows=await sql`select work_posts_enabled,service_listings_enabled,radius_km from public.civic_push_preferences where user_id=${String(user.sub)} limit 1`;
    const subs=await sql`select id from public.civic_push_subscriptions where user_id=${String(user.sub)} limit 1`;
    const fcm=await sql`select id from public.civic_fcm_tokens where user_id=${String(user.sub)} limit 1`;
    return json(200,headers,{publicKey:process.env.CIVIC_VAPID_PUBLIC_KEY||'',enabled:!!(subs.length||fcm.length),webEnabled:!!subs.length,androidEnabled:!!fcm.length,preferences:rows[0]||{work_posts_enabled:true,service_listings_enabled:true,radius_km:10}});
  }
  let input;try{input=JSON.parse(event.body||'{}');}catch(_){return json(400,headers,{error:'Invalid request.'});}
  // Scheduled delivery is authenticated separately and never accepts a browser user token.
  if(input.action==='dispatch'){
    if(!cronAuthorised)return json(401,headers,{error:'Not authorised.'});
    return dispatchQueued(sql,headers);
  }
  let user;try{user=await verifyUser(event,env);}catch(_){return json(503,headers,{error:'Could not verify account.'});}
  if(!user)return json(401,headers,{error:'Sign in to manage nearby notifications.'});
  const userId=String(user.sub);
  if(input.action==='subscribe'){
    const sub=input.subscription;
    if(!sub||typeof sub.endpoint!=='string'||!sub.endpoint.startsWith('https://')||!sub.keys||typeof sub.keys.p256dh!=='string'||typeof sub.keys.auth!=='string'||sub.endpoint.length>2048)return json(400,headers,{error:'Invalid push subscription.'});
    await sql`insert into public.civic_push_subscriptions(user_id,endpoint,subscription)
      values(${userId},${sub.endpoint},${JSON.stringify(sub)}::jsonb)
      on conflict(endpoint) do update set user_id=excluded.user_id,subscription=excluded.subscription,updated_at=now()`;
    await sql`insert into public.civic_push_preferences(user_id) values(${userId}) on conflict(user_id) do nothing`;
    return json(200,headers,{ok:true});
  }
  if(input.action==='fcm-register'){
    const token=typeof input.token==='string'?input.token.trim():'';
    if(token.length<40||token.length>4096||/\s/.test(token))return json(400,headers,{error:'Invalid Android push token.'});
    await sql`insert into public.civic_fcm_tokens(user_id,token,platform)
      values(${userId},${token},'android')
      on conflict(token) do update set user_id=excluded.user_id,updated_at=now()`;
    await sql`insert into public.civic_push_preferences(user_id) values(${userId}) on conflict(user_id) do nothing`;
    return json(200,headers,{ok:true,platform:'android'});
  }
  if(input.action==='fcm-unregister'){
    const token=typeof input.token==='string'?input.token.trim():'';
    if(token)await sql`delete from public.civic_fcm_tokens where user_id=${userId} and token=${token}`;
    else await sql`delete from public.civic_fcm_tokens where user_id=${userId}`;
    return json(200,headers,{ok:true});
  }
  if(input.action==='unsubscribe'){
    await sql`delete from public.civic_push_subscriptions where user_id=${userId}`;
    return json(200,headers,{ok:true});
  }
  if(input.action==='preferences'){
    const work=!!input.workPosts,services=!!input.serviceListings;
    await sql`insert into public.civic_push_preferences(user_id,work_posts_enabled,service_listings_enabled,radius_km,updated_at)
      values(${userId},${work},${services},10,now())
      on conflict(user_id) do update set work_posts_enabled=excluded.work_posts_enabled,service_listings_enabled=excluded.service_listings_enabled,radius_km=10,updated_at=now()`;
    return json(200,headers,{ok:true,radiusKm:10});
  }
  return json(400,headers,{error:'Unknown notification action.'});
}
module.exports=attach(handler);

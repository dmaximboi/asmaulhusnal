const { attach } = require('./_http.cjs');
const { corsHeaders } = require('./_cors.js');
const { getCivicEnvironment } = require('./_civic-env.js');
const { createPublicKey, verify } = require('node:crypto');

const jwksCache = new Map();
async function verifyUser(event, env) {
  const headers=event.headers||{};
  const auth=headers.authorization||headers.Authorization||'';
  const match=/^Bearer\s+([A-Za-z0-9._~-]+)$/i.exec(auth);
  if(!match||!env.authUrl||!env.jwksUrl)return null;
  const parts=match[1].split('.');
  if(parts.length!==3)return null;
  let header,payload;
  try{header=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8'));payload=JSON.parse(Buffer.from(parts[1],'base64url').toString('utf8'));}catch(_){return null;}
  const issuer=new URL(env.authUrl).origin,now=Math.floor(Date.now()/1000);
  if(header.alg!=='EdDSA'||typeof header.kid!=='string'||!header.kid||!payload.sub||payload.role!=='authenticated'||payload.iss!==issuer||payload.aud!==issuer||!Number.isFinite(payload.exp)||payload.exp<=now||(payload.nbf!=null&&(!Number.isFinite(payload.nbf)||payload.nbf>now)))return null;
  let jwks=jwksCache.get(env.jwksUrl);
  if(!jwks||Date.now()-jwks.at>300000){
    const response=await fetch(env.jwksUrl,{headers:{Accept:'application/json'}});
    if(!response.ok)throw new Error('JWKS unavailable');
    const body=await response.json();if(!Array.isArray(body.keys))throw new Error('Invalid JWKS');
    jwks={body,at:Date.now()};jwksCache.set(env.jwksUrl,jwks);
  }
  const key=jwks.body.keys.find(item=>item.kid===header.kid&&item.kty==='OKP'&&item.crv==='Ed25519'&&(!item.use||item.use==='sig')&&(!item.alg||item.alg==='EdDSA')&&(!Array.isArray(item.key_ops)||item.key_ops.includes('verify')));
  if(!key)return null;
  try{const publicKey=createPublicKey({key,format:'jwk'});if(publicKey.asymmetricKeyType!=='ed25519')return null;return verify(null,Buffer.from(parts[0]+'.'+parts[1]),publicKey,Buffer.from(parts[2],'base64url'))?payload:null;}catch(_){return null;}
}
function apiBase(){
  const configured=(process.env.BACHS_API_URL||'').replace(/\/+$/,'');
  if(configured==='https://sandbox-api.bachs.io'||configured==='https://api.bachs.io')return configured;
  return '';
}
async function sqlClient(url){const {neon}=await import('@neondatabase/serverless');return neon(url);}
async function handler(event){
  const headers=corsHeaders(event,{
    'Access-Control-Allow-Headers':'Content-Type, Authorization',
    'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
    'Cache-Control':'no-store',
    'Content-Type':'application/json; charset=utf-8'
  });
  if(event.httpMethod==='OPTIONS')return{statusCode:204,headers,body:''};
  if(!['GET','POST'].includes(event.httpMethod))return{statusCode:405,headers,body:JSON.stringify({error:'Method not allowed'})};
  const env=getCivicEnvironment(event);
  if(!env.databaseUrl||!process.env.BACHS_API_KEY||!process.env.BACHS_CIVIC_MONTHLY_PRODUCT_ID||!apiBase()){
    return{statusCode:503,headers,body:JSON.stringify({error:'Civic billing is not configured. Set the Bachs server environment variables.'})};
  }
  let user;
  try{user=await verifyUser(event,env);}catch(_){return{statusCode:503,headers,body:JSON.stringify({error:'Could not verify the signed-in account.'})};}
  if(!user)return{statusCode:401,headers,body:JSON.stringify({error:'Sign in to manage your Civic subscription.'})};
  let input={};
  if(event.httpMethod==='POST'){try{input=JSON.parse(event.body||'{}');}catch(_){return{statusCode:400,headers,body:JSON.stringify({error:'Invalid request.'})};}}
  try{
    const sql=await sqlClient(env.databaseUrl);
    const rows=await sql`select provider_customer_id,status,current_period_end,cancel_at_period_end,past_due_since from public.civic_subscriptions where user_id=${String(user.sub)} limit 1`;
    const saved=rows[0]||null;
    const countRows=await sql`
      select
        (select count(*)::int from public.directory_services s
          join public.directory_profiles p on p.id=s.profile_id
          where p.user_id=${String(user.sub)})
        +
        (select count(*)::int from public.directory_work_posts w
          where w.owner_user_id=${String(user.sub)}) as listing_count
    `;
    const listingCount=Math.max(0,Number(countRows[0]&&countRows[0].listing_count)||0);
    const freeListingsRemaining=Math.max(0,2-listingCount);
    if(event.httpMethod==='GET'){
      const now=Date.now();
      const active=!!(saved&&((['active','trialing'].includes(saved.status)&&saved.current_period_end&&new Date(saved.current_period_end).getTime()>now)||(saved.status==='past_due'&&saved.past_due_since&&new Date(saved.past_due_since).getTime()>now-3*24*60*60*1000)));
      return{statusCode:200,headers,body:JSON.stringify({configured:true,active,status:saved?saved.status:'none',listingCount,freeListingsRemaining,currentPeriodEnd:saved&&saved.current_period_end||null,pastDueSince:saved&&saved.past_due_since||null,graceEndsAt:saved&&saved.past_due_since?new Date(new Date(saved.past_due_since).getTime()+3*24*60*60*1000).toISOString():null,cancelAtPeriodEnd:!!(saved&&saved.cancel_at_period_end),canManage:!!(saved&&saved.provider_customer_id)})};
    }
    if(input.action==='portal'){
      if(!saved||!saved.provider_customer_id)return{statusCode:409,headers,body:JSON.stringify({error:'No Bachs billing customer is linked to this account yet.'})};
      const response=await fetch(apiBase()+'/v1/customers/'+encodeURIComponent(saved.provider_customer_id)+'/portal-sessions',{
        method:'POST',headers:{Authorization:'Bearer '+process.env.BACHS_API_KEY,Accept:'application/json'}
      });
      if(!response.ok)return{statusCode:502,headers,body:JSON.stringify({error:'Bachs could not create a billing portal session.'})};
      const body=await response.json();
      if(!body.url||!/^https:\/\/portal\.bachs\.io\//.test(body.url))return{statusCode:502,headers,body:JSON.stringify({error:'Bachs returned an invalid billing portal URL.'})};
      return{statusCode:200,headers,body:JSON.stringify({url:body.url})};
    }
    if(input.action!=='subscribe')return{statusCode:400,headers,body:JSON.stringify({error:'Unknown billing action.'})};
    if(saved&&((['active','trialing'].includes(saved.status)&&saved.current_period_end&&new Date(saved.current_period_end)>new Date())||['past_due','unpaid'].includes(saved.status))){
      const recovering=['past_due','unpaid'].includes(saved.status);
      return{statusCode:409,headers,body:JSON.stringify({error:recovering?'Your existing Bachs subscription is still recoverable. Use Manage billing to update your card; do not start a second subscription.':'Your Civic subscription is already active.',code:recovering?'PAYMENT_RECOVERY_IN_PROGRESS':'SUBSCRIPTION_ACTIVE'})};
    }
    if(listingCount<2){
      return{statusCode:403,headers,body:JSON.stringify({
        error:'Your two free Civic listings are still available. You can subscribe after publishing two listings.',
        code:'FREE_LISTINGS_REMAINING',
        listingCount,
        freeListingsRemaining
      })};
    }
    const email=typeof user.email==='string'?user.email:'';
    if(!email&&!saved?.provider_customer_id)return{statusCode:400,headers,body:JSON.stringify({error:'Your verified sign-in token did not include an email address. Please sign out and sign in again.'})};
    const appUrl=process.env.CIVIC_APP_URL||'https://asmaulhusnal.vercel.app';
    const payload={
      product_cart:[{product_id:process.env.BACHS_CIVIC_MONTHLY_PRODUCT_ID,quantity:1}],
      customer:saved?.provider_customer_id?{customer_id:saved.provider_customer_id}:{email,name:typeof user.name==='string'?user.name:email},
      billing_currency:'USD',
      metadata:{user_id:String(user.sub),product:'civic_monthly'},
      success_url:process.env.CIVIC_BILLING_SUCCESS_URL||appUrl+'/civic?billing=success',
      cancel_url:process.env.CIVIC_BILLING_CANCEL_URL||appUrl+'/civic?billing=cancelled'
    };
    const response=await fetch(apiBase()+'/v1/checkout-sessions',{
      method:'POST',
      headers:{Authorization:'Bearer '+process.env.BACHS_API_KEY,'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify(payload)
    });
    const body=await response.json().catch(()=>({}));
    if(!response.ok){
      const providerCode=String(body&&((body.error&&body.error.code)||body.code)||'').slice(0,80);
      const providerMessage=String(body&&((body.error&&(body.error.message||body.error))||body.message)||'').replace(/[\\r\\n\\t]+/g,' ').slice(0,180);
      const requestId=String(response.headers.get('x-request-id')||response.headers.get('request-id')||'').slice(0,100);
      try{console.error('[civic-billing] Bachs checkout rejected',{status:response.status,providerCode,providerMessage,requestId});}catch(_){}
      return{statusCode:502,headers,body:JSON.stringify({error:'Bachs could not start checkout. Check the API key scope, environment and monthly product configuration.',code:'BACHS_CHECKOUT_FAILED',providerCode:providerCode||null,providerMessage:providerMessage||null,providerStatus:response.status,requestId:requestId||null})};
    }
    if(!body.checkout_url||!/^https:\/\/checkout\.bachs\.io\//.test(body.checkout_url))return{statusCode:502,headers,body:JSON.stringify({error:'Bachs returned an invalid checkout URL.'})};
    return{statusCode:200,headers,body:JSON.stringify({checkoutUrl:body.checkout_url,checkoutId:body.checkout_id})};
  }catch(_){return{statusCode:503,headers,body:JSON.stringify({error:'Civic billing is temporarily unavailable.'})};}
}
module.exports=attach(handler);

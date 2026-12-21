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
  const configured=process.env.BACHS_API_URL||'';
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
    if(event.httpMethod==='GET'){
      const now=Date.now();
      const active=!!(saved&&((['active','trialing'].includes(saved.status)&&saved.current_period_end&&new Date(saved.current_period_end).getTime()>now)||(saved.status==='past_due'&&saved.past_due_since&&new Date(saved.past_due_since).getTime()>now-3*24*60*60*1000)));
      return{statusCode:200,headers,body:JSON.stringify({configured:true,active,status:saved?saved.status:'none',currentPeriodEnd:saved&&saved.current_period_end||null,pastDueSince:saved&&saved.past_due_since||null,graceEndsAt:saved&&saved.past_due_since?new Date(new Date(saved.past_due_since).getTime()+3*24*60*60*1000).toISOString():null,cancelAtPeriodEnd:!!(saved&&saved.cancel_at_period_end),canManage:!!(saved&&saved.provider_customer_id)})};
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
      const providerError=typeof body.error==='string'?body.error:
        (body.error&&typeof body.error.message==='string'?body.error.message:
        (typeof body.message==='string'?body.message:''));
      const providerCode=typeof body.code==='string'?body.code:
        (body.error&&typeof body.error.code==='string'?body.error.code:'');
      console.error('[Civic billing] Bachs checkout rejected',JSON.stringify({
        status:response.status,
        code:providerCode.slice(0,80),
        message:providerError.slice(0,180)
      }));
      let message='Bachs rejected the checkout request (HTTP '+response.status+'). Check the monthly product and billing setup.';
      if(response.status===401||response.status===403)message='Bachs rejected the server API key or its checkout permissions. Check that the key matches the selected Bachs environment.';
      else if(response.status===404)message='Bachs could not find the configured monthly product. Check that the product ID belongs to the selected Bachs environment.';
      else if(response.status===422)message='Bachs rejected the checkout details. Check the monthly product configuration and required customer fields.';
      return{statusCode:502,headers,body:JSON.stringify({error:message,code:'BACHS_CHECKOUT_REJECTED',providerStatus:response.status,providerCode:providerCode||null})};
    }
    if(!body.checkout_url||!/^https:\/\/checkout\.bachs\.io\//.test(body.checkout_url))return{statusCode:502,headers,body:JSON.stringify({error:'Bachs returned an invalid checkout URL.'})};
    return{statusCode:200,headers,body:JSON.stringify({checkoutUrl:body.checkout_url,checkoutId:body.checkout_id})};
  }catch(_){return{statusCode:503,headers,body:JSON.stringify({error:'Civic billing is temporarily unavailable.'})};}
}
module.exports=attach(handler);

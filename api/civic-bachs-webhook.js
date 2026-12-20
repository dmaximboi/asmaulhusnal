const { toEvent, send } = require('./_http.cjs');
const { getCivicEnvironment } = require('./_civic-env.js');
const crypto = require('node:crypto');

function safeEqualHex(a,b){
  if(typeof a!=='string'||typeof b!=='string'||!/^[a-f0-9]{64}$/i.test(a)||!/^[a-f0-9]{64}$/i.test(b))return false;
  const left=Buffer.from(a,'hex'),right=Buffer.from(b,'hex');
  return left.length===right.length&&crypto.timingSafeEqual(left,right);
}
function verifySignature(headers,rawBody,secret){
  if(!secret)return false;
  const v2=headers['x-bachs-signature-v2']||headers['X-Bachs-Signature-V2']||'';
  if(v2){
    const parts=String(v2).split(',').map(part=>part.trim().split('=',2));
    const timestamp=Number((parts.find(([key])=>key==='t')||[])[1]);
    if(!Number.isFinite(timestamp)||Math.abs(Date.now()/1000-timestamp)>300)return false;
    const expected=crypto.createHmac('sha256',secret).update(String(timestamp)+'.'+rawBody,'utf8').digest('hex');
    return parts.filter(([key])=>key==='v1').some(([,signature])=>safeEqualHex(expected,signature));
  }
  const timestamp=Number(headers['x-bachs-timestamp']||headers['X-Bachs-Timestamp']);
  const signature=headers['x-bachs-signature']||headers['X-Bachs-Signature']||'';
  if(!Number.isFinite(timestamp)||Math.abs(Date.now()/1000-timestamp)>300)return false;
  const expected=crypto.createHmac('sha256',secret).update(String(timestamp)+'.'+rawBody,'utf8').digest('hex');
  return safeEqualHex(expected,String(signature));
}
async function sqlClient(url){const {neon}=await import('@neondatabase/serverless');return neon(url);}
async function handler(event,dependencies={}){
  const headers={'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8'};
  if(event.httpMethod!=='POST')return{statusCode:405,headers,body:JSON.stringify({error:'Method not allowed'})};
  const env=getCivicEnvironment(event);
  if(!env.databaseUrl||!process.env.BACHS_WEBHOOK_SECRET)return{statusCode:503,headers,body:JSON.stringify({error:'Webhook endpoint is not configured'})};
  const rawBody=String(event.body||'');
  if(!verifySignature(event.headers||{},rawBody,process.env.BACHS_WEBHOOK_SECRET))return{statusCode:400,headers,body:JSON.stringify({error:'Invalid webhook signature'})};
  let eventBody;try{eventBody=JSON.parse(rawBody);}catch(_){return{statusCode:400,headers,body:JSON.stringify({error:'Invalid webhook JSON'})};}
  if(!eventBody.id||!eventBody.type||!eventBody.created_at)return{statusCode:400,headers,body:JSON.stringify({error:'Invalid webhook envelope'})};
  const subscriptionEvent=['customer.subscription.created','customer.subscription.updated','customer.subscription.deleted'].includes(eventBody.type);
  const invoiceEvent=['invoice.paid','invoice.payment_failed'].includes(eventBody.type);
  if(!subscriptionEvent&&!invoiceEvent){
    return{statusCode:200,headers,body:JSON.stringify({received:true,ignored:true})};
  }
  if(invoiceEvent){
    const invoice=eventBody.data||{};
    const subscriptionId=String(invoice.subscription&&invoice.subscription.subscription_id||'');
    const createdAt=new Date(eventBody.created_at);
    if(!subscriptionId)return{statusCode:200,headers,body:JSON.stringify({received:true,ignored:true})};
    if(!invoice.period_end||!Number.isFinite(new Date(invoice.period_end).getTime())||!Number.isFinite(createdAt.getTime())){
      return{statusCode:422,headers,body:JSON.stringify({error:'Invoice event is missing its subscription period or event timestamp'})};
    }
    if(eventBody.type==='invoice.paid'&&invoice.status!=='paid')return{statusCode:422,headers,body:JSON.stringify({error:'Paid invoice event has an unexpected status'})};
    if(eventBody.type==='invoice.payment_failed'&&invoice.status!=='open')return{statusCode:422,headers,body:JSON.stringify({error:'Failed invoice event has an unexpected status'})};
    if(!process.env.BACHS_CIVIC_MONTHLY_PRODUCT_ID)return{statusCode:503,headers,body:JSON.stringify({error:'Civic billing product is not configured'})};
    try{
      const sql=dependencies.sql||await sqlClient(env.databaseUrl);
      const status=eventBody.type==='invoice.paid'?'active':'past_due';
      const result=await sql\`
        with target as materialized (
          select s.user_id from public.civic_subscriptions s
          where s.provider='bachs' and s.provider_subscription_id=\${subscriptionId}
            and s.product_id=\${process.env.BACHS_CIVIC_MONTHLY_PRODUCT_ID} and s.status<>'canceled'
          for update
        ), accepted_event as (
          insert into public.civic_bachs_webhook_events(event_id,event_type,event_created_at)
          select \${String(eventBody.id)},\${String(eventBody.type)},\${createdAt.toISOString()}
          where exists(select 1 from target)
          on conflict(event_id) do nothing returning event_id
        ), updated as (
          update public.civic_subscriptions s
          set status=\${status},
              current_period_start=case when \${status}='active' then \${invoice.period_start||null} else s.current_period_start end,
              current_period_end=case when \${status}='active' then \${invoice.period_end} else s.current_period_end end,
              past_due_since=case when \${status}='past_due' then coalesce(s.past_due_since,\${createdAt.toISOString()}) else null end,
              event_created_at=\${createdAt.toISOString()},updated_at=now()
          from target,accepted_event
          where s.user_id=target.user_id and (s.event_created_at is null or \${createdAt.toISOString()}>=s.event_created_at)
          returning s.user_id
        )
        select exists(select 1 from target) as subscription_found,
               exists(select 1 from accepted_event) as event_accepted,
               exists(select 1 from updated) as updated
      \`;
      const state=result[0]||{};
      if(!state.subscription_found)return{statusCode:503,headers,body:JSON.stringify({error:'The subscription is not linked yet; Bachs should retry this event.'})};
      return{statusCode:200,headers,body:JSON.stringify({received:true,updated:state.updated===true,duplicate:state.event_accepted!==true})};
    }catch(_){
      return{statusCode:503,headers,body:JSON.stringify({error:'Could not persist the invoice event; Bachs should retry.'})};
    }
  }
  const sub=eventBody.data||{};
  const userId=String(sub.metadata&&sub.metadata.user_id||'');
  const subscriptionId=String(sub.subscription_id||'');
  const customerId=String(sub.customer&&sub.customer.customer_id||'');
  const productId=String(sub.product_id||'');
  if(!process.env.BACHS_CIVIC_MONTHLY_PRODUCT_ID || productId!==process.env.BACHS_CIVIC_MONTHLY_PRODUCT_ID || !sub.metadata || sub.metadata.product!=='civic_monthly'){
    return{statusCode:200,headers,body:JSON.stringify({received:true,ignored:true})};
  }
  let status=String(sub.status||'');
  if(eventBody.type==='customer.subscription.deleted')status='canceled';
  const allowed=new Set(['active','trialing','past_due','unpaid','canceled','incomplete','paused']);
  const createdAt=new Date(eventBody.created_at);
  if(!userId||!subscriptionId||!customerId||!productId||!allowed.has(status)||!sub.current_period_end||!Number.isFinite(new Date(sub.current_period_end).getTime())||!Number.isFinite(createdAt.getTime())){
    return{statusCode:422,headers,body:JSON.stringify({error:'Subscription event is missing required trusted fields'})};
  }
  try{
    const sql=dependencies.sql||await sqlClient(env.databaseUrl);
    await sql`
      with accepted_event as (
        insert into public.civic_bachs_webhook_events(event_id,event_type,event_created_at)
        values(${String(eventBody.id)},${String(eventBody.type)},${createdAt.toISOString()})
        on conflict(event_id) do nothing
        returning event_id
      )
      insert into public.civic_subscriptions(
        user_id,provider,provider_customer_id,provider_subscription_id,status,
        product_id,current_period_start,current_period_end,cancel_at_period_end,
        event_created_at,updated_at
      )
      select
        ${userId},'bachs',${customerId},${subscriptionId},${status},
        ${productId},${sub.current_period_start||null},${sub.current_period_end||null},
        coalesce(${Boolean(sub.cancel_at_period_end)},false),${createdAt.toISOString()},now()
      from accepted_event
      on conflict(user_id) do update set
        provider='bachs',
        provider_customer_id=excluded.provider_customer_id,
        provider_subscription_id=excluded.provider_subscription_id,
        status=excluded.status,
        product_id=excluded.product_id,
        current_period_start=excluded.current_period_start,
        current_period_end=excluded.current_period_end,
        cancel_at_period_end=excluded.cancel_at_period_end,
        past_due_since=case when excluded.status='past_due' then coalesce(public.civic_subscriptions.past_due_since,excluded.event_created_at) else null end,
        event_created_at=excluded.event_created_at,
        updated_at=now()
      where public.civic_subscriptions.event_created_at is null
         or excluded.event_created_at >= public.civic_subscriptions.event_created_at
    `;
    return{statusCode:200,headers,body:JSON.stringify({received:true})};
  }catch(_){
    return{statusCode:503,headers,body:JSON.stringify({error:'Could not persist the subscription event; Bachs should retry.'})};
  }
}
async function route(req,res){
  let rawBody='';
  try{
    if(typeof req.body==='string')rawBody=req.body;
    else if(Buffer.isBuffer(req.body))rawBody=req.body.toString('utf8');
    else if(req.body&&typeof req.body==='object')return send(res,{statusCode:400,body:'Raw webhook body required'});
    else{
      const chunks=[];for await(const chunk of req)chunks.push(Buffer.from(chunk));
      rawBody=Buffer.concat(chunks).toString('utf8');
    }
    const event=toEvent({...req,body:rawBody});
    send(res,await handler(event));
  }catch(_){send(res,{statusCode:500,body:'Webhook processing failed'});}
}
route.handler=handler;
route.verifySignature=verifySignature;
route.config={api:{bodyParser:false}};
module.exports=route;

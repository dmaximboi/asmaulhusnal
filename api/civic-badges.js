const { attach } = require('./_http.cjs');
const { corsHeaders } = require('./_cors.js');
const { getCivicEnvironment } = require('./_civic-env.js');

async function handler(event){
  const headers=corsHeaders(event,{
    'Access-Control-Allow-Methods':'GET, OPTIONS',
    'Cache-Control':'public, max-age=60, stale-while-revalidate=300',
    'Content-Type':'application/json; charset=utf-8'
  });
  if(event.httpMethod==='OPTIONS')return{statusCode:204,headers,body:''};
  if(event.httpMethod!=='GET')return{statusCode:405,headers,body:JSON.stringify({error:'Method not allowed'})};
  const env=getCivicEnvironment(event);
  if(!env.databaseUrl)return{statusCode:503,headers,body:JSON.stringify({error:'Civic directory is not configured.'})};
  const params=new URLSearchParams(event.rawQuery||event.queryStringParameters||{});
  const raw=params.get('profileIds')||'';
  const ids=[...new Set(raw.split(',').map(value=>value.trim()).filter(value=>/^[0-9a-f-]{36}$/i.test(value)))].slice(0,100);
  if(!ids.length)return{statusCode:200,headers,body:JSON.stringify({badges:[]})};
  try{
    const {neon}=await import('@neondatabase/serverless');
    const sql=neon(env.databaseUrl);
    const rows=await sql`
      select p.id::text as profile_id,
        exists(select 1 from public.directory_admins a where a.user_id=p.user_id) as is_admin
      from public.directory_profiles p
      where p.id=any(${ids}::uuid[]) and p.moderation_status='approved' and p.is_active=true
    `;
    return{statusCode:200,headers,body:JSON.stringify({badges:rows||[]})};
  }catch(_){
    return{statusCode:503,headers,body:JSON.stringify({error:'Could not load Civic trust badges.'})};
  }
}
module.exports=attach(handler);

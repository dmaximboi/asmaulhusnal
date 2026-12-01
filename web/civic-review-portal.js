(function () {
  'use strict';
  const SITE='https://asmaulhusnal.netlify.app';
  const API=(location.hostname==='asmaulhusnal.netlify.app'||location.hostname.endsWith('.netlify.app'))?'/.netlify/functions':SITE+'/.netlify/functions';
  const $=id=>document.getElementById(id);
  const esc=value=>String(value==null?'':value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let client=null,isAdmin=false;
  function status(message,error){const el=$('admin-status');if(el){el.textContent=message;el.classList.toggle('error',!!error);}}
  function userFrom(result){const data=result&&result.data?result.data:result;const payload=data&&data.data?data.data:data;const session=payload&&payload.session?payload.session:payload;return (payload&&payload.user)||(session&&session.user)||null;}
  function returnToCivic(reason){location.replace('civic.html?access='+reason);}
  async function initialise(){
    if(location.protocol==='file:'||location.protocol==='capacitor:'){status('Open Civic in your web browser to review submissions.',true);return;}
    status('Verifying your Google session…');
    const response=await fetch(API+'/civic-config',{headers:{Accept:'application/json'},cache:'no-store'});
    if(!response.ok)throw new Error('unavailable');
    const config=await response.json();
    if(!config.authUrl||!config.dataApiUrl)throw new Error('unavailable');
    const sdk=await import('./vendor/neon-js.js');
    client=sdk.createClient({auth:{url:config.authUrl,allowAnonymous:true},dataApi:{url:config.dataApiUrl}});
    const session=await client.auth.getSession();
    const user=userFrom(session);
    if(!user){returnToCivic('signin');return;}
    $('admin-account').textContent=user.name||user.email||'Signed in with Google';
    const check=await client.rpc('is_directory_admin');
    if(check.error)throw check.error;
    isAdmin=check.data===true||(Array.isArray(check.data)&&check.data[0]===true);
    if(!isAdmin){returnToCivic('denied');return;}
    $('admin-queue-card').hidden=false;
    status('Moderator access confirmed.');
    await loadQueue();
  }
  async function loadQueue(){
    if(!client||!isAdmin)return;
    const out=$('admin-queue');out.textContent='Loading moderation queue…';
    try{
      const result=await client.rpc('directory_moderation_queue');
      if(result.error)throw result.error;
      renderQueue(result.data||[]);
    }catch(error){try{console.error(error);}catch(_){ }out.textContent='Could not load the moderation queue.';status('The moderation queue could not be loaded.',true);}
  }
  function renderQueue(items){
    const out=$('admin-queue');
    if(!items.length){out.innerHTML='<p class="note">There are no pending submissions.</p>';return;}
    out.innerHTML=items.map(item=>{
      const services=(Array.isArray(item.services)?item.services:[]).map(service=>'<li><strong>'+esc(service.title)+'</strong> · '+esc(service.category)+'<p>'+esc(service.description||'')+'</p></li>').join('');
      const social=item.social_url&&String(item.social_url).startsWith('https://')?'<p><a class="admin-back" href="'+esc(item.social_url)+'" target="_blank" rel="noopener noreferrer">'+esc(item.social_platform||'Social profile')+'</a></p>':'';
      return '<article class="admin-queue-item" data-profile="'+esc(item.profile_id)+'"><h4>'+esc(item.display_name)+' · '+esc(item.category)+'</h4><p>'+esc(item.neighbourhood||'')+(item.neighbourhood?' · ':'')+esc(item.city||'')+'</p><p>'+esc(item.description||'')+'</p><ul>'+services+'</ul>'+social+'<label>Private moderator note<textarea data-note rows="2" maxlength="500"></textarea></label><label class="admin-check"><input type="checkbox" data-verified> Mark verified after manual checks</label><div class="admin-actions"><button class="btn pri" type="button" data-action="review" data-profile="'+esc(item.profile_id)+'" data-decision="approved">Approve</button><button class="btn" type="button" data-action="review" data-profile="'+esc(item.profile_id)+'" data-decision="rejected">Reject</button></div></article>';
    }).join('');
  }
  async function review(button){
    if(!isAdmin||!client){status('Moderator permission is required.',true);return;}
    const card=button.closest('.admin-queue-item');if(!card)return;
    button.disabled=true;
    const note=card.querySelector('[data-note]'),verified=card.querySelector('[data-verified]');
    try{
      const result=await client.rpc('directory_review_profile',{target_profile_id:button.dataset.profile,decision:button.dataset.decision,mark_verified:!!(verified&&verified.checked),moderator_note:note?note.value.trim()||null:null});
      if(result.error)throw result.error;
      status('Submission reviewed successfully.');await loadQueue();
    }catch(error){button.disabled=false;try{console.error(error);}catch(_){ }status('Could not review this submission.',true);}
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-action]');if(!button)return;
    if(button.dataset.action==='refresh')loadQueue();
    if(button.dataset.action==='signout'&&client){client.auth.signOut().finally(()=>location.replace('civic.html'));}
    if(button.dataset.action==='review')review(button);
  });
  window.addEventListener('error',event=>{status('This workspace could not be opened. Please try again shortly.',true);try{console.error(event.error||event.message);}catch(_){}});
  window.addEventListener('unhandledrejection',event=>{status('This workspace could not be opened. Please try again shortly.',true);try{console.error(event.reason);}catch(_){}});
  window.AsmaBack=function(){ location.replace('civic.html'); return true; };
  initialise().catch(error=>{try{console.error(error);}catch(_){ }status('This workspace could not be opened. Please try again shortly.',true);});
})();

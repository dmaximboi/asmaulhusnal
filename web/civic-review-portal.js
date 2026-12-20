(function () {
  'use strict';
  const SITE='https://asmaulhusnal.vercel.app';
  function civicApiRoot(){
    const host=location.hostname||'';
    if(host.endsWith('.vercel.app'))return '/api';
    return SITE+'/api';
  }
  const API=civicApiRoot();
  const $=id=>document.getElementById(id);
  const esc=value=>String(value==null?'':value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let client=null,isAdmin=false;
  function status(message,error){const el=$('admin-status');if(el){el.textContent=message;el.classList.toggle('error',!!error);}}
  function userFrom(result){const data=result&&result.data?result.data:result;const payload=data&&data.data?data.data:data;const session=payload&&payload.session?payload.session:payload;return (payload&&payload.user)||(session&&session.user)||null;}
  function civicHome(){return '/civic';}
  function returnToCivic(reason){location.replace(civicHome()+'?access='+reason);}
  async function initialise(){
    if(location.protocol==='file:'||location.protocol==='capacitor:'){status('Open Civic in your web browser to review submissions.',true);return;}
    status('Verifying your Google session…');
    const response=await fetch(API+'/civic-config',{headers:{Accept:'application/json'},cache:'no-store'});
    if(!response.ok)throw new Error('unavailable');
    const config=await response.json();
    if(!config.authUrl||!config.dataApiUrl)throw new Error('unavailable');
    const sdk=await import('./vendor/neon-js.js');
    const adapter=typeof sdk.SupabaseAuthAdapter==='function'?sdk.SupabaseAuthAdapter():undefined;
    client=sdk.createClient({auth:{url:config.authUrl,allowAnonymous:true,adapter:adapter},dataApi:{url:config.dataApiUrl}});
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
    await loadWorkQueue();
    await loadReports();
    await loadWorkReports();
    await loadAppReports();
    await loadAnalytics();
  }
  function safeHttps(value){
    try{const u=new URL(value);return u.protocol==='https:'?u.href:'';}catch(_){return '';}
  }
  function formatService(service){
    const price=service.price_type==='negotiable'?'Negotiable':
      (Number(service.price_min||0).toLocaleString()+(service.price_type==='range'?' – '+Number(service.price_max||0).toLocaleString():'')+' '+esc(service.currency_code||'XOF'));
    const terms=Array.isArray(service.search_terms)?service.search_terms.join(', '):(service.search_terms||'');
    return '<li><strong>'+esc(service.title)+'</strong> · '+esc(service.category||'')+' · '+price+'<p>'+esc(service.description||'')+'</p>'+(terms?'<p>Keywords: '+esc(terms)+'</p>':'')+'</li>';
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
      const services=(Array.isArray(item.services)?item.services:[]).map(formatService).join('');
      const photo=safeHttps(item.avatar_url);
      const social=safeHttps(item.social_url);
      const site=safeHttps(item.website_url);
      return '<article class="admin-queue-item" data-profile="'+esc(item.profile_id)+'">'+(photo?'<img class="civic-queue-photo" src="'+esc(photo)+'" alt="">':'')+'<h4>'+esc(item.display_name)+' · '+esc(item.category)+'</h4><p>'+esc(item.neighbourhood||'')+(item.neighbourhood?' · ':'')+esc(item.city||'')+'</p><p>'+esc(item.description||'')+'</p><p>Phone: '+esc(item.contact_phone||'')+' · WhatsApp: '+esc(item.whatsapp_phone||'')+'</p><ul>'+services+'</ul>'+(social?'<p><a class="admin-back" href="'+esc(social)+'" target="_blank" rel="noopener noreferrer">'+esc(item.social_platform||item.social_handle||'Social profile')+'</a></p>':'')+(site?'<p><a class="admin-back" href="'+esc(site)+'" target="_blank" rel="noopener noreferrer">'+esc(site)+'</a></p>':'')+'<label>Private moderator note<textarea data-note rows="2" maxlength="500"></textarea></label><label class="admin-check"><input type="checkbox" data-verified> Mark verified after manual checks</label><div class="admin-actions"><button class="btn pri" type="button" data-action="review" data-profile="'+esc(item.profile_id)+'" data-decision="approved">Approve</button><button class="btn" type="button" data-action="review" data-profile="'+esc(item.profile_id)+'" data-decision="rejected">Reject</button><button class="btn" type="button" data-action="review" data-profile="'+esc(item.profile_id)+'" data-decision="suspended">Suspend listing</button></div></article>';
    }).join('');
  }
  async function loadReports(){
    if(!client||!isAdmin)return;
    const out=$('admin-reports'); if(!out)return;
    out.textContent='Loading reports…';
    try{
      const result=await client.rpc('directory_moderation_reports');
      if(result.error)throw result.error;
      renderReports(result.data||[]);
    }catch(error){try{console.error(error);}catch(_){ }out.textContent='Could not load reports.';}
  }
  function renderReports(items){
    const out=$('admin-reports'); if(!out)return;
    if(!items.length){out.innerHTML='<p class="note">No open reports.</p>';return;}
    out.innerHTML=items.map(item=>'<article class="admin-queue-item" data-profile="'+esc(item.profile_id)+'" data-report="'+esc(item.report_id)+'"><h4>'+esc(item.display_name)+' · '+esc(item.city||'')+'</h4><p>'+esc(item.reason)+'</p><p>'+esc(item.details||'')+'</p><div class="admin-actions"><button class="btn" type="button" data-action="review" data-profile="'+esc(item.profile_id)+'" data-decision="suspended">Suspend listing</button><button class="btn" type="button" data-action="delete-reported" data-profile="'+esc(item.profile_id)+'">Delete listing</button><button class="btn" type="button" data-action="report-review" data-report="'+esc(item.report_id)+'" data-decision="dismissed">Dismiss report</button></div></article>').join('');
  }
  async function reviewReport(button){
    if(!isAdmin||!client)return;
    button.disabled=true;
    try{
      const result=await client.rpc('directory_review_report',{target_report_id:button.dataset.report,decision:button.dataset.decision});
      if(result.error)throw result.error;
      status('Report updated.');
      await loadReports();
    }catch(error){button.disabled=false;try{console.error(error);}catch(_){ }status('Could not update this report.',true);}
  }
  async function loadWorkQueue(){
    if(!client||!isAdmin)return;
    const out=$('admin-work-queue');if(!out)return;
    out.textContent='Loading work posts…';
    try{
      const result=await client.rpc('civic_admin_work_queue');
      if(result.error)throw result.error;
      const items=result.data||[];
      out.innerHTML=items.length?items.map(item=>'<article class="admin-queue-item"><h4>'+esc(item.title)+'</h4><p>'+esc(item.description||'')+'</p><p>'+esc(item.city||'')+(item.neighbourhood?' · '+esc(item.neighbourhood):'')+'</p><p>Owner: '+esc(item.owner_email||item.owner_user_id||'Email unavailable')+'</p><p>Submitted: '+esc(item.created_at?new Date(item.created_at).toLocaleString():'—')+'</p><div class="admin-actions"><button class="btn pri" type="button" data-action="review-work" data-work="'+esc(item.work_id)+'" data-decision="approved">Approve</button><button class="btn" type="button" data-action="review-work" data-work="'+esc(item.work_id)+'" data-decision="rejected">Reject</button></div></article>').join(''):'<p class="note">No work posts are waiting for approval.</p>';
    }catch(error){try{console.error(error);}catch(_){}out.textContent='Could not load pending work posts.';}
  }
  async function reviewWorkPost(button){
    if(!client||!isAdmin)return;
    button.disabled=true;
    try{
      const result=await client.rpc('civic_admin_review_work_post',{target_work_id:button.dataset.work,decision:button.dataset.decision});
      if(result.error)throw result.error;
      status('Work post moderation updated.');
      await loadWorkQueue();await loadAnalytics();
    }catch(error){button.disabled=false;try{console.error(error);}catch(_){}status('Could not update this work post.',true);}
  }
  async function loadWorkReports(){
    if(!client||!isAdmin)return;
    const out=$('admin-work-reports');if(!out)return;
    out.textContent='Loading work reports…';
    try{
      const result=await client.rpc('civic_admin_work_reports');
      if(result.error)throw result.error;
      const items=result.data||[];
      out.innerHTML=items.length?items.map(item=>'<article class="admin-queue-item"><h4>'+esc(item.title)+'</h4><p>Listing owner: '+esc(item.owner_email||item.owner_user_id||'Email unavailable')+'</p><p>Reported by: '+esc(item.reporter_email||item.reporter_user_id||'Email unavailable')+'</p><p>Reason: '+esc(item.reason)+'</p><p>'+esc(item.details||'No extra details supplied.')+'</p><p>Received: '+esc(item.created_at?new Date(item.created_at).toLocaleString():'—')+'</p><div class="admin-actions"><button class="btn" type="button" data-action="dismiss-work-report" data-report="'+esc(item.report_id)+'">Dismiss report</button><button class="btn" type="button" data-action="delete-reported-work" data-work="'+esc(item.work_id)+'">Delete reported work</button></div></article>').join(''):'<p class="note">No open work-post reports.</p>';
    }catch(error){try{console.error(error);}catch(_){}out.textContent='Could not load work-post reports.';}
  }
  async function dismissWorkReport(button){
    if(!client||!isAdmin)return;
    button.disabled=true;
    try{
      const result=await client.rpc('civic_admin_review_work_report',{target_report_id:button.dataset.report,decision:'dismissed'});
      if(result.error)throw result.error;
      status('Work-post report dismissed.');
      await loadWorkReports();
    }catch(error){button.disabled=false;try{console.error(error);}catch(_){}status('Could not dismiss this work-post report.',true);}
  }
  async function deleteReportedWork(button){
    if(!client||!isAdmin||!window.confirm('Permanently delete this reported work post and its associated data?'))return;
    button.disabled=true;
    try{
      const result=await client.rpc('civic_admin_delete_reported_work',{target_work_id:button.dataset.work});
      if(result.error)throw result.error;
      status('Reported work post deleted.');
      await loadWorkReports();await loadWorkQueue();await loadAnalytics();
    }catch(error){button.disabled=false;try{console.error(error);}catch(_){}status('Could not delete this reported work post.',true);}
  }
  async function loadAppReports(){
    if(!client||!isAdmin)return;
    const out=$('admin-app-reports'); if(!out)return;
    out.textContent='Loading bug reports…';
    try{
      const result=await client.rpc('asma_moderation_app_reports');
      if(result.error)throw result.error;
      renderAppReports(result.data||[]);
    }catch(error){try{console.error('[Bug report]', error);}catch(_){ }out.textContent='Could not load bug reports.';}
  }
  function renderAppReports(items){
    const out=$('admin-app-reports'); if(!out)return;
    if(!items.length){out.innerHTML='<p class="note">No open bug reports.</p>';return;}
    out.innerHTML=items.map(item=>{
      const when=item.created_at?String(item.created_at).replace('T',' ').replace(/\.\d+Z$/,' UTC'):'';
      return '<article class="admin-queue-item" data-report="'+esc(item.report_id)+'"><h4>Bug report</h4><p><strong>What they sent</strong></p><p>'+esc(item.details||'')+'</p><p>Kind: '+esc(item.kind||'bug')+'</p><p>Platform: '+esc(item.platform||'unknown')+'</p><p>App: '+esc(item.app_name||'unknown')+'</p><p>Build: '+esc(item.app_build==null?'unknown':item.app_build)+'</p><p>Received: '+esc(when||'unknown')+'</p><p class="note">Report id: '+esc(item.report_id)+'</p><div class="admin-actions"><button class="btn" type="button" data-action="app-report-review" data-report="'+esc(item.report_id)+'" data-decision="reviewed">Mark reviewed</button><button class="btn" type="button" data-action="app-report-review" data-report="'+esc(item.report_id)+'" data-decision="dismissed">Dismiss</button></div></article>';
    }).join('');
  }
  async function loadAnalytics(){
    if(!client||!isAdmin)return;
    const summary=$('admin-analytics-summary'),listing=$('admin-listing-analytics');
    try{
      const [totals,rows,clients,workRows,workSummary]=await Promise.all([client.rpc('civic_admin_analytics'),client.rpc('civic_admin_listing_analytics'),client.rpc('civic_admin_clients'),client.rpc('civic_admin_work_analytics'),client.rpc('civic_admin_work_summary')]);
      if(totals.error)throw totals.error;if(rows.error)throw rows.error;if(clients.error)throw clients.error;if(workRows.error)throw workRows.error;if(workSummary.error)throw workSummary.error;
      const item=Array.isArray(totals.data)?totals.data[0]:totals.data;
      const workItem=Array.isArray(workSummary.data)?workSummary.data[0]:workSummary.data;
      if(summary)summary.innerHTML=Object.entries({'Total users':item.total_users,'Active contributors · 30 days':item.active_users_30d,'Pending profiles':item.pending_profiles,'Approved profiles':item.approved_profiles,'Open service reports':item.open_reports,'Work posts':workItem.total_work_posts,'Pending work posts':workItem.pending_work_posts,'Approved work posts':workItem.approved_work_posts,'Open work reports':workItem.open_work_reports,'Work views':workItem.total_work_views,'Work applications':workItem.total_work_applications,'Listing events':item.total_listing_events}).map(([label,value])=>'<div class="admin-metric"><span>'+esc(label)+'</span><strong>'+esc(value==null?0:value)+'</strong></div>').join('');
      if(listing){const data=rows.data||[];listing.innerHTML=data.length?'<div class="admin-table-wrap"><table class="admin-analytics-table"><thead><tr><th>Listing</th><th>Clicks</th><th>Views</th><th>Contacts</th><th>Rating</th></tr></thead><tbody>'+data.map(x=>'<tr><td>'+esc(x.display_name)+'</td><td>'+esc(x.clicks)+'</td><td>'+esc(x.views)+'</td><td>'+esc(x.contacts)+'</td><td>'+esc(x.average_rating==null?'—':x.average_rating)+' ('+esc(x.rating_count||0)+')</td></tr>').join('')+'</tbody></table></div>':'<p class="note">No listing activity has been recorded yet.</p>';}
      const clientTable=$('admin-clients');
      if(clientTable){const data=clients.data||[];clientTable.innerHTML=data.length?'<div class="admin-table-wrap"><table class="admin-analytics-table"><thead><tr><th>Email</th><th>Client</th><th>Service listings</th><th>Work posts</th><th>Reports</th><th>Last activity</th></tr></thead><tbody>'+data.map(x=>'<tr><td>'+esc(x.email||'Email unavailable')+'</td><td>'+esc(x.display_name||x.user_id)+'</td><td>'+esc(x.service_listings)+'</td><td>'+esc(x.work_posts)+'</td><td>'+esc(x.member_reports)+'</td><td>'+esc(x.last_activity?new Date(x.last_activity).toLocaleString():'—')+'</td></tr>').join('')+'</tbody></table></div>':'<p class="note">No client accounts found.</p>';}
      const workTable=$('admin-work-analytics');
      if(workTable){const data=workRows.data||[];workTable.innerHTML=data.length?'<div class="admin-table-wrap"><table class="admin-analytics-table"><thead><tr><th>Work post</th><th>City</th><th>Owner email</th><th>Views</th><th>Applications</th></tr></thead><tbody>'+data.map(x=>'<tr><td>'+esc(x.title)+'</td><td>'+esc(x.city)+'</td><td>'+esc(x.owner_email||'Email unavailable')+'</td><td>'+esc(x.views)+'</td><td>'+esc(x.applications)+'</td></tr>').join('')+'</tbody></table></div>':'<p class="note">No work posts have been published.</p>';}
    }catch(error){try{console.error(error);}catch(_){}if(summary)summary.textContent='Analytics unavailable. Apply Civic migrations 010–014.';if(listing)listing.textContent='Listing analytics unavailable.';}
  }
  async function deleteReported(button){
    if(!client||!isAdmin||!window.confirm('Permanently delete this reported listing and its associated data?'))return;
    button.disabled=true;
    try{const result=await client.rpc('civic_admin_delete_reported_listing',{target_profile_id:button.dataset.profile});if(result.error)throw result.error;status('Reported listing deleted.');await loadReports();await loadQueue();await loadAnalytics();}
    catch(error){button.disabled=false;try{console.error(error);}catch(_){}status('Could not delete this listing.',true);}
  }
  function showAdminTab(name){
    const panes={queue:'admin-pane-queue',reports:'admin-pane-reports',bugs:'admin-pane-bugs',analytics:'admin-pane-analytics'};
    Object.keys(panes).forEach(key=>{
      const pane=$(panes[key]);
      if(pane) pane.hidden=key!==name;
    });
    document.querySelectorAll('[data-action="tab"]').forEach(button=>{
      const on=button.dataset.tab===name;
      button.classList.toggle('on', on);
      button.setAttribute('aria-selected', on?'true':'false');
    });
  }
  async function reviewAppReport(button){
    if(!isAdmin||!client)return;
    button.disabled=true;
    try{
      const result=await client.rpc('asma_review_app_report',{target_report_id:button.dataset.report,decision:button.dataset.decision});
      if(result.error)throw result.error;
      status('App report updated.');
      await loadAppReports();
    }catch(error){button.disabled=false;try{console.error(error);}catch(_){ }status('Could not update this app report.',true);}
  }
  async function review(button){
    if(!isAdmin||!client){status('Moderator permission is required.',true);return;}
    const card=button.closest('.admin-queue-item');if(!card)return;
    button.disabled=true;
    const note=card.querySelector('[data-note]'),verified=card.querySelector('[data-verified]');
    try{
      const result=await client.rpc('directory_review_profile',{target_profile_id:button.dataset.profile,decision:button.dataset.decision,mark_verified:!!(verified&&verified.checked),moderator_note:note?note.value.trim()||null:null});
      if(result.error)throw result.error;
      status('Submission reviewed successfully.');await loadQueue();await loadReports();
    }catch(error){button.disabled=false;try{console.error(error);}catch(_){ }status('Could not review this submission.',true);}
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-action]');if(!button)return;
    if(button.dataset.action==='tab'){showAdminTab(button.dataset.tab||'queue');}
    if(button.dataset.action==='refresh'){loadQueue();loadWorkQueue();loadReports();loadWorkReports();loadAppReports();loadAnalytics();}
    if(button.dataset.action==='signout'&&client){client.auth.signOut().finally(()=>location.replace(civicHome()));}
    if(button.dataset.action==='review')review(button);
    if(button.dataset.action==='review-work')reviewWorkPost(button);
    if(button.dataset.action==='dismiss-work-report')dismissWorkReport(button);
    if(button.dataset.action==='delete-reported-work')deleteReportedWork(button);
    if(button.dataset.action==='delete-reported')deleteReported(button);
    if(button.dataset.action==='report-review')reviewReport(button);
    if(button.dataset.action==='app-report-review')reviewAppReport(button);
  });
  window.addEventListener('error',event=>{status('This workspace could not be opened. Please try again shortly.',true);try{console.error(event.error||event.message);}catch(_){}});
  window.addEventListener('unhandledrejection',event=>{status('This workspace could not be opened. Please try again shortly.',true);try{console.error(event.reason);}catch(_){}});
  window.AsmaBack=function(){ location.replace(civicHome()); return true; };
  initialise().catch(error=>{try{console.error(error);}catch(_){ }status('This workspace could not be opened. Please try again shortly.',true);});
})();

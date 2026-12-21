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
    await loadReports();
    await loadAppReports();
    await loadAnalytics();
    await loadDirectoryAdmin();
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
  async function loadAppReports(){
    if(!client||!isAdmin)return;
    const out=$('admin-app-reports'); if(!out)return;
    out.innerHTML='<p class="note">Loading reports…</p>';
    try{
      const result=await client.rpc('asma_moderation_app_reports');
      if(result.error)throw result.error;
      renderAppReports(Array.isArray(result.data)?result.data:[]);
    }catch(error){
      try{console.error('[Bug report]', error);}catch(_){}
      out.innerHTML='<div class="admin-empty"><strong>Reports could not be loaded.</strong><p>Check the database migration and moderator permissions, then use Refresh to try again.</p></div>';
    }
  }
  function renderAppReports(items){
    const out=$('admin-app-reports'); if(!out)return;
    if(!items.length){out.innerHTML='<div class="admin-empty"><strong>All clear.</strong><p>No pending bug reports have been submitted.</p></div>';return;}
    out.innerHTML='<div class="admin-report-summary">'+items.length+' pending '+(items.length===1?'report':'reports')+'</div>'+items.map(item=>{
      const when=item.created_at?String(item.created_at).replace('T',' ').replace(/\.\d+Z$/,' UTC'):'';
      const d=item.device_info&&typeof item.device_info==='object'?item.device_info:{};
      const device=[d.manufacturer,d.model,d.os,d.osVersion].filter(Boolean).join(' ');
      const browser=d.browser||d.userAgent||'Not supplied';
      const screen=d.screenWidth&&d.screenHeight?d.screenWidth+' × '+d.screenHeight:'Not supplied';
      return '<article class="admin-report-card" data-report="'+esc(item.report_id)+'"><div class="admin-report-top"><h4>'+esc(item.kind==='content'?'Content report':'Bug report')+'</h4><span class="admin-report-platform">'+esc(item.platform||'unknown')+'</span></div><p class="admin-report-field-label"><strong>What they sent</strong></p><p class="admin-report-details">'+esc(item.details||'')+'</p><dl class="admin-report-meta"><div><dt>App</dt><dd>'+esc(item.app_name||'unknown')+'</dd></div><div><dt>Build</dt><dd>'+esc(item.app_build==null?'unknown':item.app_build)+'</dd></div><div><dt>Received</dt><dd>'+esc(when||'unknown')+'</dd></div></dl><details class="admin-device-details"><summary>Device diagnostics</summary><dl><div><dt>Device</dt><dd>'+esc(device||'Not supplied')+'</dd></div><div><dt>Browser / WebView</dt><dd>'+esc(browser)+'</dd></div><div><dt>Screen</dt><dd>'+esc(screen)+'</dd></div><div><dt>Locale / time zone</dt><dd>'+esc([d.locale,d.timeZone].filter(Boolean).join(' · ')||'Not supplied')+'</dd></div><div><dt>User agent</dt><dd>'+esc(d.userAgent||'Not supplied')+'</dd></div></dl></details><div class="admin-actions"><button class="btn pri" type="button" data-action="app-report-review" data-report="'+esc(item.report_id)+'" data-decision="reviewed">Mark reviewed</button><button class="btn" type="button" data-action="app-report-review" data-report="'+esc(item.report_id)+'" data-decision="dismissed">Dismiss</button></div></article>';
    }).join('');
  }
  async function loadAnalytics(){
    if(!client||!isAdmin)return;
    const summary=$('admin-analytics-summary'),listing=$('admin-listing-analytics');
    const clientTable=$('admin-clients'),workTable=$('admin-work-analytics');
    const tasks=[
      ['totals',client.rpc('civic_admin_analytics')],
      ['listing',client.rpc('civic_admin_listing_analytics')],
      ['clients',client.rpc('civic_admin_clients')],
      ['work',client.rpc('civic_admin_work_analytics')]
    ];
    const entries=await Promise.all(tasks.map(async ([key,promise])=>{try{return[key,await promise];}catch(error){return[key,{error}];}}));
    const result=Object.fromEntries(entries);
    const errorText=value=>String(value&&value.error&&(value.error.message||value.error.details)||'Request failed');
    if(summary){
      if(result.totals.error)summary.innerHTML='<p class="note">Summary unavailable: '+esc(errorText(result.totals))+'</p>';
      else{const item=Array.isArray(result.totals.data)?result.totals.data[0]:(result.totals.data||{});summary.innerHTML=Object.entries({'Total users':item.total_users,'Active contributors · 30 days':item.active_users_30d,'Pending profiles':item.pending_profiles,'Approved profiles':item.approved_profiles,'Open reports':item.open_reports,'Work posts':item.total_work_posts,'Listing events':item.total_listing_events}).map(([label,value])=>'<div class="admin-metric"><span>'+esc(label)+'</span><strong>'+esc(value==null?0:value)+'</strong></div>').join('');}
    }
    if(listing){
      if(result.listing.error)listing.innerHTML='<p class="note">Listing analytics unavailable: '+esc(errorText(result.listing))+'</p>';
      else{const data=result.listing.data||[];listing.innerHTML=data.length?'<div class="admin-table-wrap"><table class="admin-analytics-table"><thead><tr><th>Listing</th><th>Clicks</th><th>Views</th><th>Contacts</th><th>Rating</th></tr></thead><tbody>'+data.map(x=>'<tr><td>'+esc(x.display_name)+'</td><td>'+esc(x.clicks)+'</td><td>'+esc(x.views)+'</td><td>'+esc(x.contacts)+'</td><td>'+esc(x.average_rating==null?'—':x.average_rating)+' ('+esc(x.rating_count||0)+')</td></tr>').join('')+'</tbody></table></div>':'<p class="note">No listing activity has been recorded yet.</p>';}
    }
    if(clientTable){
      if(result.clients.error)clientTable.innerHTML='<p class="note">Account analytics unavailable: '+esc(errorText(result.clients))+'</p>';
      else{const data=result.clients.data||[];clientTable.innerHTML=data.length?'<div class="admin-table-wrap"><table class="admin-analytics-table"><thead><tr><th>Email</th><th>Client</th><th>Service listings</th><th>Work posts</th><th>Reports</th><th>Last activity</th></tr></thead><tbody>'+data.map(x=>'<tr><td>'+esc(x.email||'Email unavailable')+'</td><td>'+esc(x.display_name||x.user_id)+'</td><td>'+esc(x.service_listings)+'</td><td>'+esc(x.work_posts)+'</td><td>'+esc(x.member_reports)+'</td><td>'+esc(x.last_activity?new Date(x.last_activity).toLocaleString():'—')+'</td></tr>').join('')+'</tbody></table></div>':'<p class="note">No client accounts found.</p>';}
    }
    if(workTable){
      if(result.work.error)workTable.innerHTML='<p class="note">Work analytics unavailable: '+esc(errorText(result.work))+'</p>';
      else{const data=result.work.data||[];workTable.innerHTML=data.length?'<div class="admin-table-wrap"><table class="admin-analytics-table"><thead><tr><th>Work post</th><th>City</th><th>Owner email</th><th>Views</th><th>Applications</th></tr></thead><tbody>'+data.map(x=>'<tr><td>'+esc(x.title)+'</td><td>'+esc(x.city)+'</td><td>'+esc(x.owner_email||'Email unavailable')+'</td><td>'+esc(x.views)+'</td><td>'+esc(x.applications)+'</td></tr>').join('')+'</tbody></table></div>':'<p class="note">No work posts have been published.</p>';}
    }
  }
  async function loadDirectoryAdmin(){
    if(!client||!isAdmin)return;
    const users=$('admin-directory-users'),jobs=$('admin-directory-jobs'),reports=$('admin-work-reports');
    if(users)users.innerHTML='<p class="note">Loading users…</p>';
    if(jobs)jobs.innerHTML='<p class="note">Loading jobs…</p>';
    if(reports)reports.innerHTML='<p class="note">Loading job reports…</p>';
    const [userResult,jobResult,reportResult]=await Promise.all([
      client.rpc('civic_admin_directory_users'),
      client.rpc('civic_admin_directory_work_posts'),
      client.rpc('civic_admin_work_reports')
    ]);
    if(users){if(userResult.error)users.textContent='Could not load user accounts: '+String(userResult.error.message||'Database error');else renderDirectoryUsers(userResult.data||[]);}
    if(jobs){if(jobResult.error)jobs.textContent='Could not load job posts: '+String(jobResult.error.message||'Database error');else renderDirectoryJobs(jobResult.data||[]);}
    if(reports){if(reportResult.error)reports.textContent='Could not load job reports: '+String(reportResult.error.message||'Database error');else renderWorkReports(reportResult.data||[]);}
  }
  function renderDirectoryUsers(items){
    const out=$('admin-directory-users');if(!out)return;
    if(!items.length){out.innerHTML='<p class="note">No user accounts found.</p>';return;}
    out.innerHTML='<div class="admin-table-wrap"><table class="admin-analytics-table"><thead><tr><th>User</th><th>Email</th><th>Profile</th><th>Civic access</th><th>Services</th><th>Jobs</th><th>Reports</th><th>Last activity</th><th>Moderation</th></tr></thead><tbody>'+items.map(x=>{
      const last=x.last_activity?new Date(x.last_activity).toLocaleString():'—';
      const actions=x.civic_status?'<button class="btn" type="button" data-action="user-moderate" data-user="'+esc(x.user_id)+'" data-decision="restore">Restore Civic access</button>':'<button class="btn" type="button" data-action="user-moderate" data-user="'+esc(x.user_id)+'" data-decision="suspend">Suspend Civic</button><button class="btn" type="button" data-action="user-moderate" data-user="'+esc(x.user_id)+'" data-decision="remove">Delete Civic account</button>';
      return '<tr><td>'+esc(x.display_name||'Member')+'</td><td>'+esc(x.email||'Email unavailable')+'</td><td>'+esc(x.profile_status||'No Civic profile')+'</td><td>'+esc(x.civic_status||'active')+'</td><td>'+esc(x.service_listings||0)+'</td><td>'+esc(x.work_posts||0)+'</td><td>'+esc(x.member_reports||0)+'</td><td>'+esc(last)+'</td><td><div class="admin-actions">'+actions+'</div></td></tr>';
    }).join('')+'</tbody></table></div>';
  }
  function renderDirectoryJobs(items){
    const out=$('admin-directory-jobs');if(!out)return;
    if(!items.length){out.innerHTML='<p class="note">No job posts have been published.</p>';return;}
    out.innerHTML=items.map(x=>'<article class="admin-queue-item"><h4>'+esc(x.title)+'</h4><p>'+esc(x.city||'')+(x.neighbourhood?' · '+esc(x.neighbourhood):'')+' · '+esc(x.moderation_status)+'</p><p>'+esc(x.description||'')+'</p><p class="note">Owner: '+esc(x.owner_email||x.owner_user_id)+' · Views: '+esc(x.views||0)+' · Applications: '+esc(x.applications||0)+' · Open reports: '+esc(x.open_reports||0)+'</p><div class="admin-actions"><button class="btn" type="button" data-action="job-moderate" data-work="'+esc(x.work_id)+'" data-decision="cancel">Cancel job</button><button class="btn" type="button" data-action="job-moderate" data-work="'+esc(x.work_id)+'" data-decision="delete">Delete job</button></div></article>').join('');
  }
  function renderWorkReports(items){
    const out=$('admin-work-reports');if(!out)return;
    if(!items.length){out.innerHTML='<p class="note">No open reports on job posts.</p>';return;}
    out.innerHTML=items.map(x=>'<article class="admin-queue-item"><h4>'+esc(x.title)+'</h4><p>'+esc(x.reason)+'</p><p>'+esc(x.details||'')+'</p><p class="note">Owner: '+esc(x.owner_email||x.owner_user_id)+' · Reported: '+esc(x.created_at?new Date(x.created_at).toLocaleString():'—')+'</p><div class="admin-actions"><button class="btn pri" type="button" data-action="work-report-review" data-report="'+esc(x.report_id)+'" data-decision="actioned">Action report · Suspend job</button><button class="btn" type="button" data-action="work-report-review" data-report="'+esc(x.report_id)+'" data-decision="dismissed">Dismiss report</button><button class="btn" type="button" data-action="job-moderate" data-work="'+esc(x.work_id)+'" data-decision="delete">Delete job</button></div></article>').join('');
  }
  async function moderateUser(button){
    if(!isAdmin||!client)return;
    const remove=button.dataset.decision==='remove';
    if(!window.confirm(remove?"Remove this user's Civic profile, services and job posts, and block future Civic registration? Their Neon sign-in account will remain.":button.dataset.decision==='restore'?"Restore this account’s Civic access? Its old profile will need to be resubmitted and approved.":"Suspend this user's Civic profile and all their job posts?"))return;
    button.disabled=true;
    try{const result=await client.rpc('civic_admin_moderate_user',{target_user_id:button.dataset.user,action:button.dataset.decision});if(result.error)throw result.error;status(remove?'User removed from Civic.':button.dataset.decision==='restore'?'Civic access restored.':'User suspended in Civic.');await loadDirectoryAdmin();await loadAnalytics();}
    catch(error){button.disabled=false;try{console.error(error);}catch(_){}status('Could not moderate this user: '+String(error.message||''),true);}
  }
  async function moderateJob(button){
    if(!isAdmin||!client)return;
    const remove=button.dataset.decision==='delete';
    if(!window.confirm(remove?'Permanently delete this job post and its applications?':'Cancel this job post and remove it from public results?'))return;
    button.disabled=true;
    try{const result=await client.rpc('civic_admin_moderate_work_post',{target_work_id:button.dataset.work,action:button.dataset.decision});if(result.error)throw result.error;status(remove?'Job post deleted.':'Job post cancelled.');await loadDirectoryAdmin();await loadAnalytics();}
    catch(error){button.disabled=false;try{console.error(error);}catch(_){}status('Could not moderate this job: '+String(error.message||''),true);}
  }
  async function reviewWorkReport(button){
    if(!isAdmin||!client)return;
    button.disabled=true;
    try{const result=await client.rpc('civic_admin_review_work_report',{target_report_id:button.dataset.report,decision:button.dataset.decision});if(result.error)throw result.error;status('Job report updated.');await loadDirectoryAdmin();}
    catch(error){button.disabled=false;try{console.error(error);}catch(_){}status('Could not update this job report.',true);}
  }
  async function deleteReported(button){
    if(!client||!isAdmin||!window.confirm('Permanently delete this reported listing and its associated data?'))return;
    button.disabled=true;
    try{const result=await client.rpc('civic_admin_delete_reported_listing',{target_profile_id:button.dataset.profile});if(result.error)throw result.error;status('Reported listing deleted.');await loadReports();await loadQueue();await loadAnalytics();}
    catch(error){button.disabled=false;try{console.error(error);}catch(_){}status('Could not delete this listing.',true);}
  }
  function showAdminTab(name){
    const panes={queue:'admin-pane-queue',reports:'admin-pane-reports',bugs:'admin-pane-bugs',analytics:'admin-pane-analytics',directory:'admin-pane-directory'};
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
    if(button.dataset.action==='refresh'){loadQueue();loadReports();loadAppReports();loadAnalytics();loadDirectoryAdmin();}
    if(button.dataset.action==='signout'&&client){client.auth.signOut().finally(()=>location.replace(civicHome()));}
    if(button.dataset.action==='review')review(button);
    if(button.dataset.action==='delete-reported')deleteReported(button);
    if(button.dataset.action==='report-review')reviewReport(button);
    if(button.dataset.action==='app-report-review')reviewAppReport(button);
    if(button.dataset.action==='user-moderate')moderateUser(button);
    if(button.dataset.action==='job-moderate')moderateJob(button);
    if(button.dataset.action==='work-report-review')reviewWorkReport(button);
  });
  window.addEventListener('error',event=>{status('This workspace could not be opened. Please try again shortly.',true);try{console.error(event.error||event.message);}catch(_){}});
  window.addEventListener('unhandledrejection',event=>{status('This workspace could not be opened. Please try again shortly.',true);try{console.error(event.reason);}catch(_){}});
  window.AsmaBack=function(){ location.replace(civicHome()); return true; };
  initialise().catch(error=>{try{console.error(error);}catch(_){ }status('This workspace could not be opened. Please try again shortly.',true);});
})();

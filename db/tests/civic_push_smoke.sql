-- Smoke-test nearby Civic push queueing. Runs in a transaction and leaves no rows behind.
begin;

do $$
declare recipient_id uuid; owner_id uuid; far_id uuid; work_id uuid; service_id uuid;
begin
  insert into public.directory_profiles(user_id,display_name,category,city,moderation_status)
  values('push-recipient','Push Recipient','General','Test City','approved') returning id into recipient_id;
  insert into public.directory_profiles(user_id,display_name,category,city,moderation_status)
  values('push-owner','Push Owner','General','Test City','approved') returning id into owner_id;
  insert into public.directory_profiles(user_id,display_name,category,city,moderation_status)
  values('push-far-user','Far User','General','Test City','approved') returning id into far_id;

  insert into public.directory_private_locations(profile_id,user_id,latitude,longitude)
  values
    (recipient_id,'push-recipient',5.3500,-4.0000),
    (owner_id,'push-owner',5.3500,-4.0000),
    (far_id,'push-far-user',5.5000,-4.0000);

  insert into public.civic_push_subscriptions(user_id,endpoint,subscription)
  values
    ('push-recipient','https://push.example/recipient','{"endpoint":"https://push.example/recipient","keys":{"p256dh":"test","auth":"test"}}'),
    ('push-owner','https://push.example/owner','{"endpoint":"https://push.example/owner","keys":{"p256dh":"test","auth":"test"}}'),
    ('push-far-user','https://push.example/far','{"endpoint":"https://push.example/far","keys":{"p256dh":"test","auth":"test"}}');

  insert into public.directory_work_posts(owner_user_id,title,description,city,map_latitude,map_longitude,moderation_status)
  values('push-owner','Test nearby work','A sufficiently detailed work description','Test City',5.3500,-4.0000,'approved')
  returning id into work_id;

  insert into public.directory_services(profile_id,title,category,description,moderation_status,is_active)
  values(owner_id,'Test nearby service','General','A sufficiently detailed service description','approved',true)
  returning id into service_id;

  if (select count(*) from public.civic_push_queue where recipient_user_id='push-recipient') <> 2 then
    raise exception 'Expected one nearby work and one nearby service notification for the subscribed recipient';
  end if;
  if exists(select 1 from public.civic_push_queue where recipient_user_id in ('push-owner','push-far-user')) then
    raise exception 'The listing owner or a user beyond 10 km was queued';
  end if;
  if (select count(*) from public.civic_push_queue where recipient_user_id='push-recipient' and source_type='work') <> 1 then
    raise exception 'Nearby work notification was not queued';
  end if;
  if (select count(*) from public.civic_push_queue where recipient_user_id='push-recipient' and source_type='service') <> 1 then
    raise exception 'Nearby service notification was not queued';
  end if;
end;
$$;

rollback;

-- Disposable smoke test for the one-hour owner edit rule and single active work post.
begin;

insert into neon_auth."user"(id,name,email,"emailVerified",banned)
values('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Civic Edit Smoke','civic-edit-window-smoke@example.invalid',true,false)
on conflict(id) do nothing;

insert into public.directory_work_posts(id,owner_user_id,title,description,city,neighbourhood,moderation_status,created_at)
values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Original title','Original work description','Ilorin','Tanke','approved',now())
on conflict(id) do nothing;

select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',false);

select public.civic_update_work_post(
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,'Updated title','Updated work description','Ilorin','GRA',8.49,4.54
);

do $$
begin
  if not exists(select 1 from public.directory_work_posts where id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid and title='Updated title' and neighbourhood='GRA') then
    raise exception 'Owner edit did not persist';
  end if;
end $$;

update public.directory_work_posts set created_at=now()-interval '61 minutes'
where id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid;

do $$
begin
  begin
    perform public.civic_update_work_post(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,'Late title','Late work description','Ilorin','Tanke',8.49,4.54
    );
    raise exception 'Expected the one-hour edit window to reject this update';
  exception when insufficient_privilege then
    if position('WORK_EDIT_WINDOW_CLOSED' in sqlerrm)=0 then raise; end if;
  end;
end $$;

do $$
begin
  begin
    perform public.civic_create_work_post(
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Second post','This should not be allowed','Ilorin','Tanke',8.49,4.54
    );
    raise exception 'Expected one active work post to be enforced';
  exception when raise_exception then
    if position('ACTIVE_WORK_POST_EXISTS' in sqlerrm)=0 then raise; end if;
  end;
end $$;

rollback;

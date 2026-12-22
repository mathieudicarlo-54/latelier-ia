create table songevia_private.audience (
  jour date not null, kind text not null, label text not null,
  total bigint not null default 1,
  primary key (jour,kind,label)
);
create table songevia_private.audience_bits (
  jour date primary key, bits bit(65536) not null
);
alter table songevia_private.audience enable row level security;
alter table songevia_private.audience_bits enable row level security;
revoke all on songevia_private.audience, songevia_private.audience_bits from public,anon,authenticated;
grant select,insert,update,delete on songevia_private.audience, songevia_private.audience_bits to service_role;

create function public.record_audience(p_source text,p_slug text,p_slot integer)
returns void language plpgsql security invoker set search_path='' as $$
declare d date := (now() at time zone 'Europe/Paris')::date;
begin
  delete from songevia_private.audience where jour < d-29;
  delete from songevia_private.audience_bits where jour < d;
  if p_source in ('TikTok','Google','Bing','Instagram','Facebook','YouTube','Autres','Direct ou inconnu') then
    insert into songevia_private.audience as a values (d,'source',p_source,1)
      on conflict (jour,kind,label) do update set total=a.total+1;
    if p_slot between 0 and 65535 then
      insert into songevia_private.audience_bits as b values(d,set_bit(0::bit(65536),p_slot,1))
        on conflict (jour) do update set bits=set_bit(b.bits,p_slot,1);
    end if;
  end if;
  if p_slug is not null and exists(select from public.projects where status='approved' and slug=p_slug) then
    insert into songevia_private.audience as a values(d,'creation',p_slug,1)
      on conflict (jour,kind,label) do update set total=a.total+1;
  end if;
end $$;
revoke all on function public.record_audience(text,text,integer) from public,anon,authenticated;
grant execute on function public.record_audience(text,text,integer) to service_role;

create function public.admin_audience(p_days integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare d date := (now() at time zone 'Europe/Paris')::date;
begin
  if public.is_admin() is not true then raise insufficient_privilege; end if;
  if p_days is null or p_days not in (1,7,30) then raise invalid_parameter_value; end if;
  return jsonb_build_object(
    'today',(select bit_count(bits) from songevia_private.audience_bits where jour=d),
    'rows',coalesce((select jsonb_agg(r) from (
      select kind,label,sum(total)::bigint as n from songevia_private.audience
      where jour between d-p_days+1 and d group by kind,label order by sum(total) desc,label
    ) r),'[]'::jsonb));
end $$;
revoke all on function public.admin_audience(integer) from public,anon;
grant execute on function public.admin_audience(integer) to authenticated;
grant select (slug,status) on public.projects to service_role;

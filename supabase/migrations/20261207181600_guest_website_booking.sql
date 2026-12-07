-- Guests submit a pending request without an Auth account or CRM profile.
create or replace function public.appointment_attach_client()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.source = 'site_guest' and new.client_user_id is null then
    return new;
  end if;
  if new.client_profile_id is null then
    new.client_profile_id := public.ensure_client_profile(
      new.name, new.phone, new.client_email, new.client_user_id
    );
  end if;
  return new;
end;
$$;

create or replace function public.create_guest_appointment(
  p_name text, p_phone text, p_service text, p_date date, p_time time without time zone,
  p_note text, p_privacy_consent boolean
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_name text := trim(coalesce(p_name,''));
  v_phone text := trim(coalesce(p_phone,''));
  v_digits text := regexp_replace(v_phone, '[^0-9]', '', 'g');
  v_canonical text;
  v_duration integer := public.service_duration_minutes(p_service);
  v_now timestamp without time zone := timezone('Europe/Chisinau', now());
begin
  if p_privacy_consent is distinct from true then raise exception 'consent_required'; end if;
  if char_length(v_name) not between 2 and 100
      or v_name ~ '[[:cntrl:]]'
      or char_length(v_phone) not between 8 and 30
      or v_phone !~ '^[+0-9() .-]+$'
      or char_length(v_digits) not between 8 and 15
      or char_length(coalesce(p_note,'')) > 500
  then raise exception 'invalid_guest_details'; end if;
  if v_duration is null then raise exception 'invalid_service'; end if;
  if p_date is null or p_time is null or p_date > v_now::date + 180
      or p_date + p_time <= v_now
  then raise exception 'invalid_datetime'; end if;
  -- Breton is a 10-minute service; pad the occupied time to meet the calendar's minimum duration.
  v_duration := greatest(15,v_duration);
  if p_time < time '07:00' or p_time + make_interval(mins => v_duration) > time '18:00'
      or extract(minute from p_time)::integer % 30 <> 0 or extract(second from p_time) <> 0
  then raise exception 'invalid_slot'; end if;

  v_canonical := regexp_replace(v_digits, '^(00373|373|0)([0-9]{8})$', '\2');
  -- One serialization point for guest quotas and the standard date lock for the salon calendar.
  perform pg_advisory_xact_lock(904217, 316008);
  if (select count(*) from public.appointments a where a.source = 'site_guest'
      and a.created_at > now() - interval '15 minutes') >= 12
      or (select count(*) from public.appointments a where a.source = 'site_guest'
        and a.created_at > now() - interval '24 hours'
        and regexp_replace(regexp_replace(a.phone, '[^0-9]', '', 'g'),
            '^(00373|373|0)([0-9]{8})$', '\2') = v_canonical) >= 3
  then raise exception 'guest_rate_limit'; end if;
  perform pg_advisory_xact_lock(hashtext(p_date::text));
  -- The existing appointment trigger checks other bookings and time off again before insert.
  insert into public.appointments
    (name, phone, service, duration_minutes, preferred_date, preferred_time, note,
     telegram_code, status, notification_channel, source)
  values
    (v_name, v_phone, p_service, v_duration, p_date, p_time, nullif(trim(p_note),''),
     replace(gen_random_uuid()::text,'-',''), 'pending', 'phone', 'site_guest');
  return jsonb_build_object('ok',true);
end;
$$;
revoke all on function public.create_guest_appointment(text,text,text,date,time,text,boolean)
  from public, anon, authenticated;
grant execute on function public.create_guest_appointment(text,text,text,date,time,text,boolean) to anon;

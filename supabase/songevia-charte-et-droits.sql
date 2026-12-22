-- Mise à jour pour une base SONGEVIA existante. Conserver songevia_private hors des schémas exposés.
begin;
-- Les contrôles de rôle ne doivent pas être exposés en SECURITY DEFINER via l'API.
create schema if not exists songevia_private;
revoke all on schema songevia_private from public, anon, authenticated;
grant usage on schema songevia_private to anon, authenticated, service_role;
create or replace function songevia_private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Fonction securisee : l'utilisateur connecte est-il bloque par la moderation ?
create or replace function songevia_private.is_banned()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and banned = true
  );
$$;

revoke all on function songevia_private.is_admin() from public;
grant execute on function songevia_private.is_admin() to anon, authenticated, service_role;
create or replace function public.is_admin()
returns boolean language sql stable security invoker set search_path = ''
as $$ select songevia_private.is_admin(); $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

revoke all on function songevia_private.is_banned() from public;
grant execute on function songevia_private.is_banned() to anon, authenticated, service_role;
create or replace function public.is_banned()
returns boolean language sql stable security invoker set search_path = ''
as $$ select songevia_private.is_banned(); $$;
revoke all on function public.is_banned() from public;
grant execute on function public.is_banned() to anon, authenticated, service_role;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.enforce_daily_project_limit() from public, anon, authenticated;
revoke execute on function public.enforce_project_insert_defaults() from public, anon, authenticated;
revoke execute on function public.prevent_creator_admin_fields() from public, anon, authenticated;

create or replace function public.enforce_comment_charter()
returns trigger language plpgsql set search_path = public as $$
declare
  txt text;
begin
  txt := lower(coalesce(new.author_name, '') || ' ' || coalesce(new.content, ''));
  txt := translate(txt, 'àâäáãåçéèêëíìîïñóòôöõúùûüýÿœ', 'aaaaaaceeeeiiiinooooouuuuyyo');
  txt := translate(txt, '0134@$57', 'oieaasst');
  txt := regexp_replace(txt, '[^a-z0-9]+', ' ', 'g');
  txt := regexp_replace(txt, '([a-z])\1{2,}', '\1', 'g');
  if txt ~* '\y(connard(e|s|es)?|conn?asses?|encule(e|s|es)?|enculer|putains?|putes?|salopes?|salauds?|merdes?|bordel|fils de pute|fdp|niqu(e|er|ez|es)|ntm|batard(e|s|es)?|pds?|pedes?|tapettes?|gouines?|trisos?|trisomiques?|debiles?|cretin(e|s|es)?|ta gueule|tg|branleur(s|se)?|branler|branlette|couilles?|bites?|chattes?|nichons?|abruti(e|s|es)?|enfoire(e|s|es)?|fuck(ing|er|ers|ed|s)?|motherfuckers?|shit(ty|s)?|bitch(es)?|assholes?|cunts?|dick(s|head)?|pussy|whores?|sluts?|porno(s|graphique|graphie)?|porn|sexes?|sexuel(le|s|les)?|xxx|hentai|nudes?|onlyfans|fellations?|sodomie|sodomiser|viol(s|er|e|ee)?|violeurs?|pedophiles?|pedophilie|inceste|nazis?|hitler|bougnoules?|negros?|negres?|youpins?|zizi(s)?|zob(s)?|zoub(s)?|teub(s)?|kekette(s)?|penis|vagin(s)?|clito(s)?|clitoris|cul(s)?|trouduc(s)?|trou du cul|fion(s)?|anus|sein(s)?|teton(s)?|sperme|baise(s|r|e|es|ee|ees|z)?|suce(s|r|z|use|uses)?|suceur(s)?|masturb[a-z]*|orgasme(s)?|chier|chiotte(s)?|caca(s)?|pipi(s)?|petasse(s)?|pouffiasse(s)?|poufiasse(s)?|garce(s)?|con(s|ne|nes)?|bouffon(s|ne|nes)?|ordure(s)?|raclure(s)?|fumier(s)?|baltringue(s)?|va te faire( foutre| enculer| voir)?|allez vous faire( foutre| enculer| voir)?|foutre|(sale|sales) (gay|gai|homo|lesbienne|arabe|noire?|juive?|juif|blanche?|blanc|asiatique|africain|africaine|maghrebin|maghrebine|chinois|chinoise|rom)s?|(je deteste|je hais|dehors|a mort|mort a|mort aux|tuez|faut tuer) (les )?(gays|homos|homosexuels|homosexuelles|lesbiennes|arabes|noirs|juifs|blancs|asiatiques|africains|maghrebins|chinois|roms)|va (te )?mourir|suicide toi|tue toi|je vais te tuer|terroristes?|attentats?)\y' then
    raise exception 'Commentaire bloqué. Merci de respecter la charte tout public.';
  end if;
  return new;
end;
$$;

commit;

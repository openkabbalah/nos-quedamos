begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('20000000-0000-4000-8000-000000000001','owner@example.test',now()),
 ('20000000-0000-4000-8000-000000000002','staff@example.test',null);
insert into members(property_id,user_id,role)
 select id,'20000000-0000-4000-8000-000000000001','owner' from properties where slug='alma-calma';
set local role authenticated;
set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000001"}';
do $$
declare
 p uuid:=(panel_properties()#>>'{0,id}')::uuid;
 t uuid:=(panel_settings(p)#>>'{unit_types,0,id}')::uuid;
begin
 insert into storage.objects values('property-videos',p::text||'/video.mp4');
 begin
   insert into storage.objects values('property-videos',p::text||'/otro.mp4');
   raise exception 'Se admitió un segundo video';
 exception when insufficient_privilege then null; end;
 begin
   insert into storage.objects values('property-videos',gen_random_uuid()::text||'/video.mp4');
   raise exception 'Se admitió un video en otra propiedad';
 exception when insufficient_privilege then null; end;
 perform save_setting(p,'location',p,'{"lat":0,"lng":0}');
 begin
   perform save_setting(p,'location',p,'{"lat":91,"lng":0}');
   raise exception 'Latitud inválida';
 exception when check_violation then null; end;
 insert into storage.objects values('property-photos',p::text||'/foto.jpg');
 insert into storage.objects values('property-photos',p::text||'/logo-123.svg');
 if panel_settings(p)#>>'{properties,0,video_last}' is distinct from 'false' then raise exception 'Orden inicial'; end if;
 perform save_setting(p,'photos',p,'{"video_last":true,"video_url":"video.mp4"}');
 perform save_setting(p,'photos',p,'{"gallery":["foto.jpg"]}');
 if panel_settings(p)#>>'{properties,0,video_last}' is distinct from 'true' then raise exception 'Orden perdido'; end if;
 perform save_setting(p,'photos',p,'{"video_last":false}');
 if panel_settings(p)#>>'{properties,0,video_url}' is distinct from 'video.mp4' or
    panel_settings(p)#>>'{properties,0,video_last}' is distinct from 'false' then raise exception 'Cambio de orden'; end if;
 perform save_setting(p,'photos',p,'{"video_url":null}');
 if panel_settings(p)#>>'{properties,0,video_url}' is not null then raise exception 'Quitar video'; end if;
 perform save_setting(p,'design',p,'{"logo_url":"https://example.test/logo.svg","brand_color":"#ABC123","background_color":"#fafafa"}');
 perform save_setting(p,'integration',p,'{"show_groups":false,"show_waitlist":false}');
 if panel_settings(p)#>>'{properties,0,brand_color}' is distinct from '#ABC123' then raise exception 'Diseño'; end if;
 if panel_settings(p)#>>'{properties,0,background_color}' is distinct from '#fafafa' then raise exception 'Fondo'; end if;
 begin
   insert into storage.objects values('property-photos',gen_random_uuid()::text||'/logo-124.jpg');
   raise exception 'Se subió una imagen en otra carpeta';
 exception when insufficient_privilege then null; end;
 perform save_setting(p,'properties',p,'{"name":"Prueba","listed":false}');
 if (property_directory()->'items') @> '[{"slug":"alma-calma"}]' then raise exception 'La sede sigue publicada'; end if;
 perform save_setting(p,'properties',p,'{"listed":true}');
 if not (property_directory()->'items') @> '[{"name":"Prueba","slug":"alma-calma"}]' then raise exception 'No se publicó la sede'; end if;
 perform save_setting(p,'coupons',null,'{"code":"TEST","batch":5,"percent":10}');
 if (select count(*) from coupons where property_id=p and code like 'TEST-%')<>5 then raise exception 'Lote'; end if;
 perform save_setting(p,'rates',null,jsonb_build_object('starts_on',current_date,'ends_on',current_date+1,
    'unit_type_id',t,'price',20000,'min_nights',2,'closed',false,'closed_arrival',true,'closed_departure',true));
 if (select count(*) from rates where unit_type_id=t and day between current_date and current_date+1 and closed_arrival and closed_departure)<>2 then raise exception 'Rango'; end if;
 perform save_setting(p,'team_invites',null,'{"email":"staff@example.test","role":"reception"}');
end;
$$;
set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000002"}';
select accept_team();
do $$ begin if panel_properties()<>'[]'::jsonb then raise exception 'Sin verificar'; end if; end; $$;
reset role;
update auth.users set email_confirmed_at=now() where email='staff@example.test';
set local role authenticated;
select accept_team();
do $$
declare p uuid:=(panel_properties()#>>'{0,id}')::uuid;
begin
 if panel_properties()#>>'{0,role}' is distinct from 'reception' then raise exception 'Rol'; end if;
 perform panel_report(p);
 begin
   perform save_setting(p,'properties',p,'{"listed":false}');
   raise exception 'Recepción pudo ocultar la propiedad';
 exception when insufficient_privilege then null; end;
 begin
   insert into storage.objects values('property-videos',p::text||'/video.mp4');
   raise exception 'Recepción pudo subir un video';
 exception when insufficient_privilege then null; end;
 begin
   perform save_setting(p,'location',p,'{"lat":0,"lng":0}');
   raise exception 'Recepción pudo cambiar las coordenadas';
 exception when insufficient_privilege then null; end;
 begin
   insert into storage.objects values('property-photos',p::text||'/logo-125.png');
   raise exception 'Recepción pudo subir el logo';
 exception when insufficient_privilege then null; end;
 begin
   perform save_setting(p,'design',p,'{"logo_url":"https://example.test/falso.png"}');
   raise exception 'Recepción pudo guardar el logo';
 exception when insufficient_privilege then null; end;
 begin
   perform save_setting(p,'photos',p,'{"video_last":true}');
   raise exception 'Recepción pudo cambiar el orden del video';
 exception when insufficient_privilege then null; end;
 begin
   perform save_setting(p,'properties',p,'{"name":"No autorizado"}');
   raise exception 'Recepción pudo editar ajustes';
 exception when insufficient_privilege then null; end;
 begin
   perform panel_settings(p);
   raise exception 'Recepción pudo leer ajustes';
 exception when insufficient_privilege then null; end;
end;
$$;
rollback;

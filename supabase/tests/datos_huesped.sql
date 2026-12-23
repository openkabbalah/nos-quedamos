begin;
insert into auth.users(id) values ('21000000-0000-4000-8000-000000000001');
insert into members(property_id,user_id,role) values
 ('10000000-0000-4000-8000-000000000001','21000000-0000-4000-8000-000000000001','owner');
do $$
declare d jsonb;
begin
 d:=private.guest_data('{"country":"Argentina","document":"30.000.000","province":"Córdoba","city":"Ciudad Ejemplo","address":"Calle Ejemplo 100"}',true);
 if d->>'dni'<>'30000000' or d->>'passport' is not null then raise exception 'DNI %',d; end if;
 d:=private.guest_data('{"country":"Uruguay","document":"ab 123456","province":"Montevideo","city":"Montevideo","address":"Rambla 1"}',true);
 if d->>'passport'<>'AB123456' or d->>'dni' is not null then raise exception 'Pasaporte %',d; end if;
 begin perform private.guest_data('{"country":"Argentina","document":"30000000"}',true); raise exception 'Incompleto aceptado';
 exception when invalid_parameter_value then null; end;
 begin perform private.guest_data('{"document":"12"}',false); raise exception 'DNI corto aceptado';
 exception when invalid_parameter_value then null; end;
 if (booking_page('alma-calma')->>'askGuestData')::boolean then raise exception 'Debe venir apagado'; end if;
end $$;
set local role authenticated;
set local request.jwt.claims='{"sub":"21000000-0000-4000-8000-000000000001"}';
do $$
declare p uuid:='10000000-0000-4000-8000-000000000001';
begin
 perform set_ask_guest_data(p,true);
 if not (select ask_guest_data from properties where id=p) then raise exception 'No prendió'; end if;
 begin perform save_guest_data(p,gen_random_uuid(),'{}'); raise exception 'Reserva ajena';
 exception when insufficient_privilege then null; end;
end $$;
rollback;

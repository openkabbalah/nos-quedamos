begin;
do $$
declare
 key text:=repeat('a',64); r jsonb; d date:=current_date+20; dates jsonb; x uuid;
begin
 dates:=jsonb_build_array(jsonb_build_object('from',d,'to',d+3,'normal',90000,'price',72000));
 r:=offer_owner('create',key,jsonb_build_object('consent',true,'name','Cabaña','locality','Mina Clavero',
   'whatsapp','+5493515550101','channel','web','dates',dates,'details',jsonb_build_object('minNights',2)));
 x:=(r#>>'{dates,0,id}')::uuid;
 if r ? 'token_hash' then raise exception 'Expone el enlace privado'; end if;
 if (select normal_price from offer_dates where id=x)<>9000000 or (r#>>'{dates,0,price}')::int<>72000
   then raise exception 'Montos mal guardados'; end if;
 if jsonb_array_length(offer_public())<>1 or offer_contact(x)->>'whatsapp'<>'+5493515550101'
   then raise exception 'No se publicó al instante'; end if;
 if offer_public()#>>'{0,perPerson}'<>'false' then raise exception 'Falta por persona'; end if;
 if offer_public()#>>'{0,details,minNights}'<>'2' or offer_public()#>>'{0,offer}'<>r->>'id'
   then raise exception 'Falta la ficha'; end if;
 perform offer_owner('remove',key,jsonb_build_object('id',x));
 if offer_public()<>'[]'::jsonb then raise exception 'No se dio de baja'; end if;
 begin
   perform offer_owner('add',key,jsonb_build_object('dates',jsonb_build_array(
     jsonb_build_object('from',d,'to',d+1,'normal',100,'price',100))));
   raise exception 'Se aceptó una oferta sin descuento';
 exception when check_violation then null; end;
 begin
   perform offer_moderate('list');
   raise exception 'Moderó sin permiso';
 exception when insufficient_privilege then null; end;
end $$;
rollback;

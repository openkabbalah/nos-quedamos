-- Los archivos de la galería se sirven públicamente. Solo el dueño de la
-- carpeta puede subir fotos, siempre con nombres nuevos.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
      values('property-photos','property-photos',true,5242880,array['image/jpeg','image/png','image/webp'])
      on conflict(id) do nothing;
    create policy property_photo_insert on storage.objects for insert to authenticated
      with check(bucket_id='property-photos' and exists (
        select from public.properties p where p.id::text=split_part(objects.name,'/',1)
          and (private.staff(p.id)='owner' or private.is_admin())
      ));
  end if;
end;
$$;

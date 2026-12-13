-- Datos ilustrativos. Sin cuentas, claves ni datos de huéspedes.
do $$
declare
  p constant uuid := '10000000-0000-4000-8000-000000000001';
  org constant uuid := '10000000-0000-4000-8000-000000000002';
  standard constant uuid := '10000000-0000-4000-8000-000000000003';
  superior constant uuid := '10000000-0000-4000-8000-000000000004';
begin
  insert into public.organizations(id, property_id, name)
    values (org, p, 'Alma Calma') on conflict (id) do nothing;
  insert into public.properties(id, organization_id, slug, name, location, check_in, check_out)
    values (p, org, 'alma-calma', 'Alma Calma', 'Agua de Oro, Córdoba', '15:00', '10:00')
    on conflict (id) do nothing;
  insert into public.unit_types(id, property_id, name, capacity, beds, base_price) values
    (standard,p,'Bungalow Estándar',2,'1 matrimonial',8000000),
    (superior,p,'Bungalow Superior',4,'1 matrimonial y 2 individuales',12000000)
    on conflict (id) do nothing;
  insert into public.units(property_id, unit_type_id, name, sort_order) values
    (p,standard,'B1',1),(p,standard,'B2',2),(p,superior,'B3',3),(p,superior,'B4',4)
    on conflict (property_id,name) do nothing;
end;
$$;

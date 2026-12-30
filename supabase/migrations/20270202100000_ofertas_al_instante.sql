-- Fechas Libres: se publican al instante, sin aprobación previa. El admin puede dar de baja.
alter table public.offer_dates alter column approved set default true;
update public.offer_dates set approved=true where not approved and removed_at is null;

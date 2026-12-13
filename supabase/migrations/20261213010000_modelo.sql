create schema if not exists private;
revoke all on schema private from public;
create type public.staff_role as enum ('owner','reception','housekeeping');
create type public.booking_status as enum ('in_payment','pending','confirmed','in_house','completed','cancelled','expired');
create type public.cleaning_status as enum ('dirty','cleaning','ready','out_of_service');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null,
  name text not null,
  plan text not null default 'trial',
  subscription_status text not null default 'trial',
  expires_at timestamptz,
  unique (property_id, id)
);

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid generated always as (id) stored,
  organization_id uuid not null references public.organizations(id),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and slug not in ('panel','admin','auth')),
  name text not null,
  location text,
  description text,
  check_in time,
  check_out time,
  late_checkout text,
  breakfast text,
  pets_policy text,
  policies text,
  bank_details jsonb,
  deposit_percent numeric(5,2) not null default 20 check (deposit_percent between 0 and 100),
  hold_minutes integer not null default 15 check (hold_minutes > 0),
  whatsapp text,
  unique (organization_id, id),
  unique (property_id, id)
);

-- La organización identifica su sede principal, sin limitar las demás sedes.
alter table public.organizations add foreign key (id, property_id)
  references public.properties (organization_id, id) deferrable initially deferred;

create table public.members (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.staff_role not null,
  unique (user_id, property_id),
  unique (property_id, id)
);

create table public.unit_types (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  name text not null,
  capacity integer not null check (capacity > 0),
  beds text,
  photos text[],
  description text,
  amenities text[],
  base_price bigint check (base_price >= 0),
  weekend_price bigint check (weekend_price >= 0),
  unique (property_id, name),
  unique (property_id, id)
);

create table public.units (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  unit_type_id uuid not null,
  name text not null,
  sort_order integer not null default 0,
  cleaning_status public.cleaning_status not null default 'ready',
  cleaning_notes text,
  unique (property_id, name),
  unique (property_id, id),
  foreign key (property_id, unit_type_id) references public.unit_types (property_id, id)
);

create table public.rate_plans (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  name text not null,
  unique (property_id, name),
  unique (property_id, id)
);

create table public.rates (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  rate_plan_id uuid not null,
  unit_type_id uuid not null,
  day date not null,
  price bigint not null check (price >= 0),
  min_nights integer not null default 1 check (min_nights > 0),
  closed boolean not null default false,
  closed_arrival boolean not null default false,
  closed_departure boolean not null default false,
  unique (property_id, rate_plan_id, unit_type_id, day),
  unique (property_id, id),
  foreign key (property_id, rate_plan_id) references public.rate_plans (property_id, id),
  foreign key (property_id, unit_type_id) references public.unit_types (property_id, id)
);

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  name text not null,
  unit_type_id uuid not null,
  starts_on date not null,
  ends_on date not null,
  check (starts_on <= ends_on),
  price bigint not null check (price >= 0),
  min_nights integer not null default 1 check (min_nights > 0),
  arrival_days smallint[],
  unique (property_id, id),
  foreign key (property_id, unit_type_id) references public.unit_types (property_id, id)
);

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  name text not null,
  kind text not null check (kind in ('long_stay','early','last_minute','weekdays')),
  percent numeric(5,2) check (percent > 0 and percent <= 100),
  amount bigint check (amount > 0),
  check (num_nonnulls(percent, amount) = 1),
  conditions jsonb not null default '{}',
  active boolean not null default true,
  unique (property_id, id)
);

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  code text not null,
  percent numeric(5,2) check (percent > 0 and percent <= 100),
  amount bigint check (amount > 0),
  check (num_nonnulls(percent, amount) = 1),
  valid_from date,
  valid_until date,
  check (valid_until >= valid_from),
  max_uses integer check (max_uses > 0),
  uses integer not null default 0 check (uses >= 0 and (max_uses is null or uses <= max_uses)),
  minimum_amount bigint check (minimum_amount >= 0),
  stackable boolean not null default false,
  unique (property_id, code),
  unique (property_id, id)
);

create table public.extras (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  name text not null,
  kind text not null check (kind in ('stay','night','person','slot')),
  price bigint not null check (price >= 0),
  capacity integer check (capacity > 0),
  unique (property_id, id)
);

create table public.extra_slots (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  extra_id uuid not null,
  starts_at timestamptz not null,
  capacity integer not null check (capacity > 0),
  occupied integer not null default 0 check (occupied between 0 and capacity),
  unique (property_id, extra_id, id),
  unique (property_id, extra_id, starts_at),
  unique (property_id, id),
  foreign key (property_id, extra_id) references public.extras (property_id, id)
);

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  name text not null,
  email text,
  whatsapp text,
  dni text,
  notes text,
  stay_count integer not null default 0 check (stay_count >= 0),
  unique (property_id, id)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  code text not null,
  guest_id uuid,
  status public.booking_status not null default 'pending',
  channel text not null default 'direct',
  origin text,
  check_in date not null,
  check_out date not null,
  check (check_in < check_out),
  adults integer not null default 1 check (adults > 0),
  children integer not null default 0 check (children >= 0),
  babies integer not null default 0 check (babies >= 0),
  pets integer not null default 0 check (pets >= 0),
  coupon_id uuid,
  promotion_id uuid,
  discount bigint not null default 0 check (discount >= 0),
  total bigint not null check (total >= 0),
  deposit bigint not null check (deposit between 0 and total),
  balance bigint not null check (balance between 0 and total),
  notes text,
  unique (property_id, code),
  unique (property_id, id, check_in, check_out, status),
  unique (property_id, id),
  foreign key (property_id, guest_id) references public.guests (property_id, id),
  foreign key (property_id, coupon_id) references public.coupons (property_id, id),
  foreign key (property_id, promotion_id) references public.promotions (property_id, id)
);

create table public.booking_units (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  booking_id uuid not null,
  unit_id uuid not null,
  check_in date not null,
  check_out date not null,
  check (check_in < check_out),
  status public.booking_status not null,
  nightly_prices bigint[] not null check (cardinality(nightly_prices) = check_out - check_in and array_ndims(nightly_prices) = 1 and array_position(nightly_prices, null) is null and 0 <= all(nightly_prices)),
  unique (property_id, booking_id, unit_id),
  unique (property_id, id),
  foreign key (property_id, unit_id) references public.units (property_id, id),
  foreign key (property_id, booking_id, check_in, check_out, status) references public.bookings (property_id, id, check_in, check_out, status) on update cascade on delete cascade
);

create table public.booking_extras (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  booking_id uuid not null,
  extra_id uuid not null,
  slot_id uuid,
  quantity integer not null check (quantity > 0),
  price bigint not null check (price >= 0),
  unique (property_id, id),
  foreign key (property_id, booking_id) references public.bookings (property_id, id),
  foreign key (property_id, extra_id) references public.extras (property_id, id),
  foreign key (property_id, extra_id, slot_id) references public.extra_slots (property_id, extra_id, id)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  booking_id uuid not null,
  method text not null,
  amount bigint not null check (amount > 0),
  status text not null,
  receipt text,
  mp_payment_id text unique,
  unique (property_id, id),
  foreign key (property_id, booking_id) references public.bookings (property_id, id)
);

create table public.holds (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  unit_id uuid not null,
  booking_id uuid,
  check_in date not null,
  check_out date not null,
  check (check_in < check_out),
  expires_at timestamptz not null,
  unique (property_id, id),
  foreign key (property_id, unit_id) references public.units (property_id, id),
  foreign key (property_id, booking_id) references public.bookings (property_id, id)
);

create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  unit_id uuid not null,
  check_in date not null,
  check_out date not null,
  check (check_in < check_out),
  reason text,
  origin text not null default 'manual',
  unique (property_id, id),
  foreign key (property_id, unit_id) references public.units (property_id, id)
);

create table public.message_templates (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  event text not null,
  channel text not null check (channel in ('email','whatsapp')),
  body text not null,
  unique (property_id, event, channel),
  unique (property_id, id)
);

create table public.message_log (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  event text not null,
  channel text not null check (channel in ('email','whatsapp')),
  body text not null,
  booking_id uuid,
  recipient text not null,
  sent_at timestamptz,
  status text not null,
  unique (property_id, id),
  foreign key (property_id, booking_id) references public.bookings (property_id, id)
);

create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  booking_id uuid not null,
  dni text,
  license_plate text,
  arrival_at timestamptz,
  accepted_rules boolean not null default false,
  signature text,
  unique (property_id, id),
  foreign key (property_id, booking_id) references public.bookings (property_id, id)
);

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  check_in date not null,
  check_out date not null,
  check (check_in < check_out),
  guests integer not null check (guests > 0),
  contact text not null,
  notified_at timestamptz,
  unique (property_id, id)
);

create table public.vouchers (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  code text not null,
  amount bigint not null check (amount > 0),
  buyer text not null,
  recipient text not null,
  balance bigint not null check (balance between 0 and amount),
  unique (property_id, code),
  unique (property_id, id)
);

create table public.group_quotes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  units integer not null check (units > 0),
  spaces text,
  meals text,
  total bigint not null check (total >= 0),
  status text not null,
  unique (property_id, id)
);

create table public.holidays (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  day date not null,
  name text not null,
  long_weekend boolean not null default false,
  unique (property_id, day),
  unique (property_id, id)
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id),
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid not null,
  before_data jsonb,
  after_data jsonb,
  unique (property_id, id)
);


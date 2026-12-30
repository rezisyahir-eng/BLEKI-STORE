-- BLEKI STORE: jalankan SEKALI di Supabase > SQL Editor
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  email text, name text default '', phone text default '',
  role text not null default 'pelanggan' check (role in ('pelanggan','admin')),
  created_at timestamptz default now()
);
create table categories (id bigint generated always as identity primary key, name text not null unique);
create table products (
  id bigint generated always as identity primary key,
  category_id bigint references categories on delete set null,
  name text not null, description text default '', detail text default '', image_url text default '',
  price int not null check (price >= 1000),
  discount_price int check (discount_price >= 1000 and discount_price < price),
  stock int not null default 0 check (stock >= 0),
  sold int not null default 0, active boolean not null default true,
  created_at timestamptz default now()
);
create table vouchers (
  code text primary key check (code = upper(code)),
  type text not null check (type in ('persen','nominal')),
  value int not null check (value > 0),
  min_total int not null default 0, quota int not null default 100, used int not null default 0,
  expires_at timestamptz, active boolean not null default true
);
create table orders (
  id uuid primary key default gen_random_uuid(),
  number text unique not null,
  user_id uuid not null references profiles,
  subtotal int not null, discount int not null default 0, total int not null,
  voucher text, status text not null default 'menunggu_pembayaran'
    check (status in ('menunggu_pembayaran','dibayar','diproses','selesai','dibatalkan','kedaluwarsa','refund','perlu_dicek')),
  payment_url text, customer_note text default '', admin_note text default '',
  expires_at timestamptz not null, paid_at timestamptz, created_at timestamptz default now()
);
create table order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references orders on delete cascade,
  product_id bigint references products on delete set null,
  name text not null, price int not null, qty int not null check (qty > 0)
);
create table payments (
  id bigint generated always as identity primary key,
  order_id uuid not null references orders on delete cascade,
  status text, method text, amount int, created_at timestamptz default now()
);
create table reviews (
  order_id uuid primary key references orders on delete cascade,
  user_id uuid not null references profiles, name text not null,
  rating int not null check (rating between 1 and 5),
  body text not null check (length(body) between 3 and 500),
  created_at timestamptz default now()
);
create table settings (id int primary key default 1 check (id = 1),
  banner_title text default 'Belanja produk digital di BLEKI STORE',
  banner_text text default 'Top up game, voucher, dan produk digital.',
  service_info text default 'Pesanan bisa dibuat 24 jam.',
  whatsapp text default '62895328193175', instagram text default '', tiktok text default '', email text default '');
insert into settings (id) values (1);
insert into categories (name) values ('Langganan Resmi'),('Aplikasi Premium'),('Top Up Game'),('Voucher Digital'),('Produk Digital Lainnya');

create function new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, name, phone) values (new.id, new.email,
    left(coalesce(new.raw_user_meta_data->>'name',''),80), left(coalesce(new.raw_user_meta_data->>'phone',''),20));
  return new;
end $$;
create trigger on_signup after insert on auth.users for each row execute function new_user();

create function is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from profiles where id = auth.uid() and role = 'admin') $$;

-- stok & voucher dikembalikan bila pesanan batal sebelum dibayar
create function order_status_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = old.status then return new; end if;
  if old.status = 'menunggu_pembayaran' and new.status in ('dibatalkan','kedaluwarsa') then
    update products p set stock = p.stock + i.qty from order_items i where i.order_id = new.id and i.product_id = p.id;
    update vouchers set used = greatest(used-1,0) where code = new.voucher;
  elsif old.status in ('dibatalkan','kedaluwarsa') and new.status not in ('perlu_dicek','refund') then
    raise exception 'Pesanan yang sudah batal tidak bisa diaktifkan lagi';
  end if;
  return new;
end $$;
create trigger order_status before update of status on orders for each row execute function order_status_guard();

create function voucher_discount(p_code text, p_subtotal int) returns int language plpgsql stable security definer set search_path = public as $$
declare v vouchers;
begin
  select * into v from vouchers where code = upper(trim(p_code)) and active and used < quota
    and (expires_at is null or expires_at > now()) and p_subtotal >= min_total;
  if not found then raise exception 'Voucher tidak berlaku'; end if;
  return least(p_subtotal, case v.type when 'persen' then (p_subtotal::bigint * least(v.value,100) / 100)::int else v.value end);
end $$;

create function create_order(p_user uuid, p_items jsonb, p_voucher text, p_note text) returns orders
language plpgsql security definer set search_path = public as $$
declare o orders; it record; p products; v_sub int := 0; v_disc int := 0; v_code text := nullif(upper(trim(p_voucher)),'');
begin
  -- lepas stok pesanan lama yang tidak dibayar (jeda 1 jam untuk webhook yang terlambat)
  update orders set status = 'kedaluwarsa' where status = 'menunggu_pembayaran' and expires_at < now() - interval '1 hour';
  if (select count(*) from orders where user_id = p_user and status = 'menunggu_pembayaran') >= 3 then
    raise exception 'Selesaikan dulu pesanan yang belum dibayar';
  end if;
  if jsonb_array_length(p_items) not between 1 and 30 then raise exception 'Keranjang tidak valid'; end if;
  insert into orders (number, user_id, subtotal, total, expires_at, customer_note)
    values ('BLK-' || to_char(now(),'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
            p_user, 0, 0, now() + interval '60 minutes', left(coalesce(p_note,''),300))
    returning * into o;
  for it in select (e->>'id')::bigint id, sum((e->>'qty')::int)::int qty from jsonb_array_elements(p_items) e group by 1 order by 1 loop
    if it.qty < 1 or it.qty > 100 then raise exception 'Jumlah tidak valid'; end if;
    update products set stock = stock - it.qty where id = it.id and active and stock >= it.qty returning * into p;
    if not found then raise exception 'Stok tidak cukup atau produk tidak tersedia'; end if;
    insert into order_items (order_id, product_id, name, price, qty) values (o.id, p.id, p.name, coalesce(p.discount_price,p.price), it.qty);
    v_sub := v_sub + coalesce(p.discount_price,p.price) * it.qty;
  end loop;
  if v_code is not null then
    perform 1 from vouchers where code = v_code for update;
    v_disc := voucher_discount(v_code, v_sub);
    update vouchers set used = used + 1 where code = v_code;
  end if;
  if v_sub - v_disc < 1000 then raise exception 'Minimal pembayaran Rp1.000'; end if;
  update orders set subtotal = v_sub, discount = v_disc, total = v_sub - v_disc, voucher = v_code where id = o.id returning * into o;
  return o;
end $$;

-- dipanggil hanya oleh webhook (service role); aman bila notifikasi terkirim berulang
create function apply_payment(p_number text, p_status text, p_method text, p_amount int) returns void
language plpgsql security definer set search_path = public as $$
declare o orders;
begin
  select * into o from orders where number = p_number for update;
  if not found then return; end if;
  if p_amount <> o.total then raise exception 'Nominal tidak cocok'; end if;
  insert into payments (order_id, status, method, amount) values (o.id, p_status, p_method, p_amount);
  if p_status = 'paid' then
    if o.status = 'menunggu_pembayaran' then
      update orders set status = 'dibayar', paid_at = now() where id = o.id;
      update products p set sold = p.sold + i.qty from order_items i where i.order_id = o.id and i.product_id = p.id;
    elsif o.status in ('dibatalkan','kedaluwarsa') then
      update orders set status = 'perlu_dicek', paid_at = now() where id = o.id;
    end if;
  elsif p_status = 'failed' and o.status = 'menunggu_pembayaran' then
    update orders set status = 'kedaluwarsa' where id = o.id;
  elsif p_status = 'refund' then
    update orders set status = 'refund' where id = o.id;
  end if;
end $$;

create function admin_report() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Akses ditolak'; end if;
  return json_build_object(
    'pendapatan', (select coalesce(sum(total),0) from orders where status in ('dibayar','diproses','selesai')),
    'pesanan', (select count(*) from orders),
    'perlu_diproses', (select count(*) from orders where status in ('dibayar','perlu_dicek')),
    'pelanggan', (select count(*) from profiles where role = 'pelanggan'),
    'produk', (select count(*) from products),
    'harian', (select coalesce(json_agg(d),'[]') from (
        select to_char(paid_at at time zone 'Asia/Jakarta','YYYY-MM-DD') tanggal, count(*) pesanan, sum(total) total
        from orders where status in ('dibayar','diproses','selesai') group by 1 order by 1 desc limit 30) d));
end $$;

revoke execute on function create_order(uuid,jsonb,text,text), apply_payment(text,text,text,int) from public, anon, authenticated;
grant execute on function create_order(uuid,jsonb,text,text), apply_payment(text,text,text,int) to service_role;

alter table profiles enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table vouchers enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table payments enable row level security;
alter table reviews enable row level security;
alter table settings enable row level security;

create policy p_read on profiles for select using (id = auth.uid() or is_admin());
create policy p_upd on profiles for update using (id = auth.uid());
revoke update on profiles from anon, authenticated;
grant update (name, phone) on profiles to authenticated;
create policy c_read on categories for select using (true);
create policy c_adm on categories for all using (is_admin()) with check (is_admin());
create policy pr_read on products for select using (active or is_admin());
create policy pr_adm on products for all using (is_admin()) with check (is_admin());
create policy v_adm on vouchers for all using (is_admin()) with check (is_admin());
create policy o_read on orders for select using (user_id = auth.uid() or is_admin());
create policy o_adm on orders for update using (is_admin()) with check (is_admin());
revoke update on orders from anon, authenticated;
grant update (status, admin_note) on orders to authenticated;
create policy i_read on order_items for select using (exists(select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or is_admin())));
create policy pay_read on payments for select using (exists(select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or is_admin())));
create policy r_read on reviews for select using (true);
create policy r_ins on reviews for insert with check (user_id = auth.uid() and exists(select 1 from orders o where o.id = order_id and o.user_id = auth.uid() and o.status = 'selesai'));
create policy r_del on reviews for delete using (is_admin());
create policy s_read on settings for select using (true);
create policy s_adm on settings for update using (is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('produk','produk',true,2097152,array['image/jpeg','image/png','image/webp']);
create policy img_adm on storage.objects for insert to authenticated with check (bucket_id = 'produk' and public.is_admin());

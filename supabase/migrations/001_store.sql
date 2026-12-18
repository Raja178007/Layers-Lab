begin;
-- Keep store data outside the public PostgREST schema.
create schema layers;
revoke all on schema layers from public;

create table layers.categories (
 id text primary key check (id ~ '^[a-z0-9-]+$'),
 name text not null
);
create table layers.products (
 id text primary key check (id ~ '^[a-z0-9-]+$'),
 category text not null references layers.categories,
 name text not null,
 description text not null,
 price integer not null check (price between 1 and 1000000),
 original integer check (original > price),
 badge text not null default '',
 tone text not null check (tone ~ '^#[0-9a-fA-F]{6}$'),
 shadow text not null check (shadow ~ '^#[0-9a-fA-F]{6}$'),
 image text check (image ~ '^https://'),
 position integer not null default 0,
 active boolean not null default true
);
create table layers.variants (
 product_id text references layers.products,
 size text check (length(size) between 1 and 20),
 stock integer not null check (stock >= 0),
 position integer not null default 0,
 primary key(product_id,size)
);
create view layers.catalog as
 select p.id,p.name,p.category,c.name as "categoryName",p.description,p.price,p.original,
 p.badge,p.image,array[p.tone,p.shadow] as colors,p.position,
 jsonb_object_agg(v.size,v.stock) as stock,
 array_agg(v.size order by v.position,v.size) as sizes
 from layers.products p join layers.categories c on c.id=p.category
 join layers.variants v on p.id=v.product_id
 where p.active group by p.id,c.name;

create table layers.orders (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 status text not null default 'inquiry' check (status in ('inquiry','confirmed','paid','shipped','cancelled')),
 total integer not null check (total > 0)
);
create table layers.order_items (
 order_id uuid references layers.orders on delete cascade,
 product_id text,
 size text,
 name text not null,
 qty integer not null check (qty between 1 and 20),
 unit_price integer not null,
 primary key(order_id,product_id,size),
 foreign key(product_id,size) references layers.variants
);

-- An inquiry does not reserve stock. The merchant confirms it on WhatsApp.
create function layers.inquire(items jsonb) returns uuid language plpgsql as $$
declare
 ref uuid;
 n integer;
 amount integer;
begin
 if jsonb_typeof(items) is distinct from 'array' or jsonb_array_length(items) not between 1 and 20 then
  raise exception 'Invalid basket' using errcode='22023';
 end if;
 select count(distinct (b.id,b.size)),sum(b.qty*p.price) into n,amount
 from jsonb_to_recordset(items) b(id text,size text,qty int,price int)
 join layers.products p on p.id=b.id and p.active and p.price=b.price
 join layers.variants v on v.product_id=b.id and v.size=b.size
 where b.qty between 1 and least(v.stock,20);
 if n <> jsonb_array_length(items) then
  raise exception 'Check price, size and stock' using errcode='22023';
 end if;
 insert into layers.orders(total) values (amount) returning id into ref;
 insert into layers.order_items
 select ref,b.id,b.size,p.name,b.qty,p.price
 from jsonb_to_recordset(items) b(id text,size text,qty int)
 join layers.products p on p.id=b.id;
 return ref;
end $$;
revoke all on function layers.inquire(jsonb) from public;
commit;

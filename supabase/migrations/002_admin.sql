begin;
-- Initialize an empty production catalog without loading sample products.
insert into layers.categories (id,name) values
 ('hoodies','Hoodies'),('sweatshirts','Sweatshirts'),('shirts','Shirts'),
 ('tshirts','T-shirts'),('jeans','Jeans')
on conflict do nothing;

create table layers.admin_sessions (
 digest text primary key,
 expires_at timestamptz not null
);
revoke all on layers.admin_sessions from public;
create index admin_session_expiry on layers.admin_sessions(expires_at);
create index orders_recent on layers.orders(created_at desc,id);
commit;

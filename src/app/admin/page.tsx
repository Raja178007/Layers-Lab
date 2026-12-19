import { authorized, configured } from "./auth";
import { db, whatsapp } from "@/lib/db";
import { money } from "@/lib/store";
import { Access, Inventory, type Listing } from "./Controls";
import styles from "./admin.module.css";

export const metadata = {
  title: "Store admin",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

async function Products() {
  const categories = await db!<
    { id: string; name: string }[]
  >`select id,name from layers.categories order by name`;
  const products = await db!<Listing[]>`
 select p.id,p.name,p.description,p.category,p.price,p.original,p.image,p.active,
 jsonb_agg(jsonb_build_object('size',v.size,'stock',v.stock) order by v.position,v.size) as variants
 from layers.products p join layers.variants v on p.id=v.product_id
 group by p.id order by p.position,p.name`;
  return (
    <Inventory
      products={products.map((p) => ({ ...p }))}
      categories={categories.map((c) => ({ ...c }))}
    />
  );
}

async function Orders({ query, page }: { query: string; page: number }) {
  const rows = await db!<
    {
      id: string;
      created_at: Date;
      total: number;
      status: string;
      items: { name: string; size: string; qty: number; unit_price: number }[];
    }[]
  >`
 select o.id,o.created_at,o.total,o.status,jsonb_agg(jsonb_build_object(
 'name',i.name,'size',i.size,'qty',i.qty,'unit_price',i.unit_price) order by i.name,i.size) as items
 from layers.orders o join layers.order_items i on o.id=i.order_id
 where strpos(o.id::text,${query.toLowerCase()})>0
 group by o.id order by o.created_at desc,o.id limit 21 offset ${(page - 1) * 20}`;
  const url = (n: number) =>
    "/admin?view=orders&q=" + encodeURIComponent(query) + "&page=" + n;
  return (
    <>
      <p className="muted">
        An inquiry is saved before WhatsApp opens. Match the reference with a
        message from the customer before confirming stock or accepting payment.
      </p>
      <form className={styles.actions} action="/admin">
        <input type="hidden" name="view" value="orders" />
        <input
          type="search"
          aria-label="Order reference"
          name="q"
          placeholder="Search by reference"
          defaultValue={query}
          maxLength={36}
        />
        <button>Search</button>
        <a href="/admin?view=orders" className="inline">
          Refresh all
        </a>
      </form>
      {!rows.length && <p className={styles.empty}>No matching inquiries.</p>}
      {rows.slice(0, 20).map((row) => (
        <article key={row.id} className={styles.item}>
          <div className={styles.details}>
            <p>
              <b>{row.status.toUpperCase()}</b> ·{" "}
              {row.created_at.toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
              })}{" "}
              IST
            </p>
            <code>{row.id}</code>
            {row.items.map((i, index) => (
              <p key={index}>
                {i.name} ({i.size}) × {i.qty} · {money(i.qty * i.unit_price)}
              </p>
            ))}
          </div>
          <strong className="price">{money(row.total)}</strong>
        </article>
      ))}
      <div className={styles.actions}>
        {page > 1 && (
          <a className="inline" href={url(page - 1)}>
            Newer
          </a>
        )}
        {rows.length > 20 && (
          <a className="inline" href={url(page + 1)}>
            Older
          </a>
        )}
      </div>
    </>
  );
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!(await authorized()))
    return (
      <div className={"glass " + styles.login + " " + styles.admin}>
        <p className={styles.kicker}>Layers Lab</p>
        <h1>Store admin</h1>
        {configured ? (
          <Access />
        ) : (
          <p>
            Admin access is unavailable until the store owner completes the
            server setup.
          </p>
        )}
      </div>
    );
  const { view, q, page } = await searchParams;
  const orders = view === "orders";
  return (
    <div className={styles.admin}>
      <div className="row">
        <div>
          <p className={styles.kicker}>Layers Lab</p>
          <h1>Store admin</h1>
        </div>
        <Access signedIn />
      </div>
      <div className={styles.tabs}>
        <a href="/admin" aria-current={!orders ? "page" : undefined}>
          Products
        </a>
        <a href="/admin?view=orders" aria-current={orders ? "page" : undefined}>
          Order inquiries
        </a>
      </div>
      {!whatsapp && (
        <p className="muted">
          Ordering is paused until a WhatsApp number is configured.
        </p>
      )}
      <div className={"glass " + styles.panel}>
        {orders ? (
          <Orders
            query={typeof q === "string" ? q.trim().slice(0, 36) : ""}
            page={
              typeof page === "string" && /^[1-9]\d{0,5}$/.test(page)
                ? Number(page)
                : 1
            }
          />
        ) : (
          <Products />
        )}
      </div>
    </div>
  );
}

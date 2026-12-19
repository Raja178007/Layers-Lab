"use client";
import { useState, type FormEvent } from "react";
import { money } from "@/lib/store";
import styles from "./admin.module.css";

export type Listing = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  original: number | null;
  image: string | null;
  active: boolean;
  variants: { size: string; stock: number }[];
};
type Category = { id: string; name: string };

function useSave() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(body: Record<string, unknown>, next = "/admin") {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/admin/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        window.location.replace(next);
        return;
      }
      setError((await res.json()).error);
    } catch {
      setError(
        "Connection interrupted. Reload to check whether the change was saved.",
      );
    }
    setBusy(false);
  }
  return { busy, submit, warning: error ? <p role="alert">{error}</p> : null };
}

export function Access({ signedIn = false }: { signedIn?: boolean }) {
  const { busy, submit, warning } = useSave();
  if (signedIn)
    return (
      <div>
        <button disabled={busy} onClick={() => submit({ action: "logout" })}>
          Sign out
        </button>
        {warning}
      </div>
    );
  return (
    <form
      method="post"
      action="/admin/manage"
      className={styles.stack}
      onSubmit={(e) => {
        e.preventDefault();
        submit({
          action: "login",
          key: new FormData(e.currentTarget).get("key"),
        });
      }}
    >
      <label>
        Admin key
        <input
          required
          type="password"
          name="key"
          autoComplete="current-password"
        />
      </label>
      {warning}
      <button className="button" disabled={busy}>
        Sign in
      </button>
    </form>
  );
}

function Editor({
  product,
  categories,
  cancel,
}: {
  product?: Listing;
  categories: Category[];
  cancel: () => void;
}) {
  const [variants, setVariants] = useState(
    product?.variants.map((v) => v.size) ?? [""],
  );
  const { busy, submit, warning } = useSave();
  const [price, setPrice] = useState(product?.price.toString() ?? "");
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const read = (key: string) => String(form.get(key) ?? "").trim();
    submit({
      action: product ? "edit" : "add",
      id: product?.id,
      name: read("name"),
      category: read("category"),
      description: read("description"),
      price: Number(price),
      original: read("original") ? Number(read("original")) : null,
      image: read("image"),
      variants: variants.map((_, i) => ({
        size: read("size" + i).toUpperCase(),
        stock: Number(read("stock" + i)),
      })),
    });
  }
  return (
    <form onSubmit={save} className={styles.stack}>
      <h2>{product ? "Edit product" : "Add product"}</h2>
      <div className={styles.grid}>
        <label>
          Product name
          <input
            name="name"
            required
            maxLength={120}
            defaultValue={product?.name}
          />
        </label>
        <label>
          Category
          <select name="category" required defaultValue={product?.category}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Price (₹)
          <input
            type="number"
            name="price"
            required
            min={1}
            max={1000000}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        <label>
          Original price (₹, optional)
          <input
            type="number"
            name="original"
            min={Number(price) + 1}
            max={10000000}
            defaultValue={product?.original ?? ""}
          />
        </label>
      </div>
      <label>
        Description
        <textarea
          name="description"
          required
          maxLength={800}
          rows={3}
          defaultValue={product?.description}
        />
      </label>
      <label>
        Photo URL (optional)
        <input
          name="image"
          type="url"
          placeholder="https://…"
          maxLength={2048}
          defaultValue={product?.image ?? ""}
        />
      </label>
      <div>
        <h3>Sizes and stock</h3>
        <p className="muted">Enter zero to mark a size sold out.</p>
      </div>
      {variants.map((v, i) => (
        <div className={styles.grid} key={i}>
          <label>
            Size {i + 1}
            <input
              name={"size" + i}
              required
              defaultValue={v}
              readOnly={!!v}
              maxLength={20}
              placeholder="M or 32"
            />
          </label>
          <label>
            Units in stock
            <input
              name={"stock" + i}
              type="number"
              required
              min={0}
              max={100000}
              defaultValue={product?.variants[i]?.stock}
            />
          </label>
        </div>
      ))}
      <div className={styles.actions}>
        {variants.length < 24 && (
          <button type="button" onClick={() => setVariants([...variants, ""])}>
            + Add size
          </button>
        )}
        {variants.length > (product?.variants.length ?? 1) && (
          <button
            type="button"
            onClick={() => setVariants(variants.slice(0, -1))}
          >
            Remove last size
          </button>
        )}
      </div>
      {warning}
      <div className={styles.actions}>
        <button type="button" disabled={busy} onClick={cancel}>
          Cancel
        </button>
        <button disabled={busy} className="button">
          {product ? "Save changes" : "Publish product"}
        </button>
      </div>
    </form>
  );
}

export function Inventory({
  products,
  categories,
}: {
  products: Listing[];
  categories: Category[];
}) {
  const [editor, setEditor] = useState<Listing | "new" | null>(null);
  const [archived, setArchived] = useState(false);
  const [filter, setFilter] = useState("");
  const { busy, submit, warning } = useSave();
  function open(p: Listing | "new") {
    setEditor(p);
    window.scrollTo(0, 0);
  }
  if (editor)
    return (
      <Editor
        product={editor === "new" ? undefined : editor}
        categories={categories}
        cancel={() => setEditor(null)}
      />
    );
  const list = products.filter(
    (p) =>
      p.active !== archived &&
      p.name.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  return (
    <>
      <div className={styles.actions}>
        <input
          type="search"
          aria-label="Search products"
          placeholder="Search products"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <select
          aria-label="Visibility"
          value={archived ? "archived" : "active"}
          onChange={(e) => setArchived(e.target.value === "archived")}
        >
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
        <button className="button" onClick={() => open("new")}>
          + Add product
        </button>
      </div>
      {warning}
      {!list.length && <p className={styles.empty}>No products here yet.</p>}
      {list.map((p) => (
        <article key={p.id} className={styles.item}>
          <div className={styles.details}>
            <h3>{p.name}</h3>
            <p>
              {categories.find((c) => c.id === p.category)?.name} ·{" "}
              {money(p.price)}
            </p>
            <div className={styles.sizes}>
              {p.variants.map((v) => (
                <span key={v.size}>
                  {v.size} × {v.stock}
                </span>
              ))}
            </div>
          </div>
          <div className={styles.actions}>
            {p.active && <button onClick={() => open(p)}>Edit</button>}
            <button
              disabled={busy}
              onClick={() => {
                if (
                  p.active &&
                  !window.confirm(
                    "Remove “" +
                      p.name +
                      "” from the shop? You can restore it from Archived.",
                  )
                )
                  return;
                submit({ action: p.active ? "archive" : "restore", id: p.id });
              }}
            >
              {p.active ? "Remove" : "Restore"}
            </button>
          </div>
        </article>
      ))}
    </>
  );
}

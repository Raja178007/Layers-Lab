"use client";
import { createContext, useContext, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "./Icon";
import { type Product, type Item, limit } from "@/lib/store";

const lifetime = 30 * 86400000;
type Basket = {
  recent: Product[];
  clearRecent: () => void;
  items: Item[];
  ready: boolean;
  live: boolean;
  products: Product[];
  change: (item: Item, delta: number) => void;
};
const BasketContext = createContext<Basket | null>(null);
export function useCart() {
  return useContext(BasketContext)!;
}

function read(key: string) {
  try {
    return JSON.parse(localStorage.getItem("layerslab." + key) || "null");
  } catch {
    return null;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem("layerslab." + key, JSON.stringify(value));
  } catch {
    /* In-memory state still works. */
  }
}
const nav = [
  ["/", "Home"],
  ["/shop", "Shop"],
  ["/cart", "Cart"],
  ["/policies", "Policies"],
  ["/about", "About"],
];
export function Store({
  products,
  phone,
  instagram,
  live,
  children,
}: {
  products: Product[];
  phone: string | null;
  instagram: string | null;
  live: boolean;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const router = useRouter();
  const [recent, setRecent] = useState<Product[]>([]);
  const [expires, setExpires] = useState(0);
  function clearRecent() {
    setRecent([]);
    save("recent", []);
  }
  useEffect(() => {
    const now = Date.now();
    const old = read("recent");
    const rows: { id: string; time: number }[] = Array.isArray(old)
      ? old.filter(
          (x) =>
            x?.time > now - lifetime && products.some((p) => p.id === x.id),
        )
      : [];
    const viewed = products.find((p) => path === "/product/" + p.id);
    const list = viewed
      ? [
          { id: viewed.id, time: now },
          ...rows.filter((x) => x.id !== viewed.id),
        ].slice(0, 4)
      : rows;
    save("recent", list);
    setRecent(list.map((x) => products.find((p) => p.id === x.id)!));
  }, [path, products]);
  useEffect(() => {
    if (!expires) return;
    function check() {
      if (Date.now() >= expires) {
        setItems([]);
        setExpires(0);
        if (read("cart")?.expires === expires) save("cart", null);
      }
    }
    const timer = setInterval(check, 60000);
    window.addEventListener("focus", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [expires]);
  const [dark, setDark] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  function notify(text: string) {
    setMessage(text);
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setMessage(""), 2600);
  }
  useEffect(() => {
    const hash = location.hash.slice(1);
    if (path === "/" && hash) {
      const route =
        nav.find(([url]) => url === "/" + hash)?.[0] ||
        (products.some((p) => p.category === hash)
          ? "/categories/" + hash
          : null);
      if (route) router.replace(route);
    }
  }, [router, path, products]);
  useEffect(() => {
    const theme = read("theme");
    const dark =
      theme === "dark" ||
      (!theme && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    setDark(dark);
    const raw = read("cart");
    const legacy = Array.isArray(raw);
    const until = legacy ? Date.now() + lifetime : raw?.expires;
    const saved = legacy
      ? raw
      : Number.isFinite(until) && until > Date.now()
        ? raw.items
        : null;
    const clean: Item[] = [];
    if (Array.isArray(saved))
      for (const row of saved) {
        const p = products.find((p) => p.id === row?.id);
        if (
          !p ||
          !Number.isInteger(row.qty) ||
          row.qty < 1 ||
          !limit(p, row.size) ||
          clean.some((i) => i.id === row.id && i.size === row.size)
        )
          continue;
        clean.push({
          id: p.id,
          size: row.size,
          qty: Math.min(row.qty, limit(p, row.size)),
        });
      }
    if (Array.isArray(saved) && JSON.stringify(clean) !== JSON.stringify(saved))
      notify("Cart updated for current availability");
    setExpires(clean.length ? until : 0);
    if (raw)
      save("cart", clean.length ? { items: clean, expires: until } : null);
    setItems(clean);
    setReady(true);
    return () => {
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, [products]);
  function change(item: Item, delta: number) {
    const p = products.find((p) => p.id === item.id)!;
    const found = items.find((i) => i.id === item.id && i.size === item.size);
    const qty = (found?.qty || 0) + delta;
    if (qty > limit(p, item.size)) return notify("Size limit reached");
    if (!found && items.length >= 20)
      return notify("Maximum 20 different items");
    const next = found
      ? items
          .map((i) => (i === found ? { ...i, qty } : i))
          .filter((i) => i.qty > 0)
      : [...items, { ...item, qty }];
    setItems(next);
    const until = next.length ? Date.now() + lifetime : 0;
    setExpires(until);
    save("cart", until ? { items: next, expires: until } : null);
    if (delta > 0 && path !== "/cart")
      notify(p.name + " · " + item.size + " added");
  }
  const count = items.reduce((s, i) => s + i.qty, 0);
  return (
    <BasketContext.Provider
      value={{ items, ready, products, live, change, recent, clearRecent }}
    >
      <header className="glass">
        <div className="wrap bar">
          <Link className="brand" href="/">
            <svg viewBox="0 0 28 28" aria-hidden="true">
              <path d="M2 8 14 2l12 6-12 6zM2 14l12 6 12-6M2 20l12 6 12-6" />
            </svg>
            Layers Lab
          </Link>
          <nav aria-label="Main">
            {nav.map(([url, label]) => (
              <Link
                key={url}
                href={url}
                aria-current={path === url ? "page" : undefined}
              >
                {label}
                {url === "/cart" ? " (" + count + ")" : ""}
              </Link>
            ))}
          </nav>
          <button
            id="theme"
            className="round"
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            onClick={() => {
              const value = dark ? "light" : "dark";
              document.documentElement.dataset.theme = value;
              save("theme", value);
              setDark(!dark);
            }}
          >
            <Icon name={dark ? "moon" : "sun"} />
          </button>
        </div>
      </header>
      <main className="wrap">{children}</main>
      <footer>
        <div className="wrap row">
          <span>Layers Lab, Ludhiana, Punjab.</span>
          <div className="social">
            {instagram && (
              <a href={"https://instagram.com/" + instagram}>
                <Icon name="instagram" />
                Instagram
              </a>
            )}
            {phone && (
              <a href={"https://wa.me/" + phone}>
                <Icon name="whatsapp" />
                WhatsApp
              </a>
            )}
          </div>
        </div>
      </footer>
      <div id="toast" role="status" className={message ? "show" : ""}>
        {message}
      </div>
    </BasketContext.Provider>
  );
}

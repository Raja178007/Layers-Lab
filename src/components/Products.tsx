"use client";
import { useState, useId } from "react";
import Link from "next/link";
import { type Product, limit, money } from "@/lib/store";
import { useCart } from "./Store";
import styles from "./Products.module.css";

function Artwork({ p }: { p: Product }) {
  const uid = useId();
  const hoodie = p.category === "hoodies";
  return (
    <div className={"photo " + styles.photo}>
      {p.image ? (
        <img loading="lazy" src={p.image} alt={p.name} />
      ) : (
        <>
          <svg
            className={styles.sketch}
            viewBox="0 0 240 240"
            role="img"
            aria-label={p.name + " illustration"}
          >
            <defs>
              <linearGradient id={uid} x2=".7" y2="1">
                <stop stopColor={p.colors[0]} />
                <stop offset="1" stopColor={p.colors[1]} />
              </linearGradient>
            </defs>
            <g
              fill={"url(#" + uid + ")"}
              stroke={p.colors[1]}
              strokeWidth="1.3"
            >
              <path d="M93 54 58 66Q43 71 37 95L14 179 41 188 66 129 64 201Q120 208 176 201L174 129 199 188 226 179 203 95Q197 71 182 66L147 54Z" />
              <path d="M16 181L12 195 34 202 39 188M224 181L228 195 206 202 201 188M65 202V214Q120 222 175 214V202" />
              <path
                fill="#0002"
                stroke="none"
                d="M66 129L68 91 76 172 68 160 73 201H64ZM174 129L172 91 164 172 172 160 167 201H176Z"
              />
              {hoodie ? (
                <>
                  <path d="M92 55Q81 43 95 24Q120 11 145 24Q159 43 148 55L120 77Z" />
                  <path fill="#0004" d="M96 47Q120 29 144 47L120 74Z" />
                  <path d="M80 185V168Q94 163 96 150H144Q146 163 160 168V185Z" />
                  <path
                    d="M110 70V108M130 70V100"
                    stroke="#ffffff85"
                    strokeWidth="2"
                  />
                </>
              ) : (
                <path d="M93 54Q120 80 147 54L142 50Q120 61 98 50Z" />
              )}
              {p.id === "quarter" && (
                <path d="M97 62V40Q120 45 143 40V62L120 75Z" />
              )}
              {["zip", "quarter"].includes(p.id) && (
                <path
                  d={hoodie ? "M120 76V217" : "M120 44V110"}
                  stroke="#fff8"
                  strokeWidth="2"
                />
              )}
            </g>
            {p.id === "graphic" && (
              <text
                x="120"
                y="127"
                textAnchor="middle"
                fontWeight="800"
                fill="white"
                stroke="none"
              >
                LAYERS
              </text>
            )}
          </svg>
          <span className={styles.caption}>Illustration</span>
        </>
      )}
      {p.badge && <span className="badge">{p.badge}</span>}
    </div>
  );
}

export function Card({
  p,
  selected = "",
  detail = false,
}: {
  p: Product;
  selected?: string;
  detail?: boolean;
}) {
  const { change, ready } = useCart();
  const available = p.sizes.filter((s) => limit(p, s) > 0);
  const [size, setSize] = useState(selected || available[0] || "");
  const href = "/product/" + p.id;
  return (
    <article className={"card glass " + (detail ? styles.detail : "")}>
      {detail ? (
        <Artwork p={p} />
      ) : (
        <Link href={href} aria-label={"View " + p.name}>
          <Artwork p={p} />
        </Link>
      )}
      <div className="details">
        {detail ? (
          <h1>{p.name}</h1>
        ) : (
          <h3>
            <Link href={href}>{p.name}</Link>
          </h3>
        )}
        <p>{p.description}</p>
        <div className="price">
          {money(p.price)} {p.original && <del>{money(p.original)}</del>}
        </div>
        <form
          className="actions"
          onSubmit={(e) => {
            e.preventDefault();
            change({ id: p.id, size, qty: 1 }, 1);
          }}
        >
          {available.length > 0 && (
            <select
              aria-label={"Size for " + p.name}
              value={size}
              onChange={(e) => setSize(e.target.value)}
            >
              {p.sizes.map((s) => (
                <option key={s} value={s} disabled={!limit(p, s)}>
                  {s}
                </option>
              ))}
            </select>
          )}
          <button
            className="button"
            type="submit"
            disabled={!ready || !limit(p, size)}
          >
            {available.length ? "Add to cart" : "Sold out"}
          </button>
        </form>
        {detail && (
          <p>
            Delivery within Punjab. Confirm availability on WhatsApp before
            paying by UPI.
          </p>
        )}
      </div>
    </article>
  );
}

export function Listing({
  products,
  title,
}: {
  products: Product[];
  title: string;
}) {
  const [size, setSize] = useState("");
  const [price, setPrice] = useState("");
  const sizes = [...new Set(products.flatMap((p) => p.sizes))];
  const matches = products.filter(
    (p) =>
      (!size || limit(p, size) > 0) &&
      (!price ||
        (price === "low"
          ? p.price < 800
          : price === "mid"
            ? p.price >= 800 && p.price <= 1000
            : p.price > 1000)),
  );
  return (
    <>
      <h1>{title}</h1>
      <div className="filters">
        <select
          aria-label="Filter by size"
          value={size}
          onChange={(e) => setSize(e.target.value)}
        >
          <option value="">All sizes</option>
          {sizes.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Filter by price"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        >
          <option value="">Any price</option>
          <option value="low">Under ₹800</option>
          <option value="mid">₹800 to ₹1,000</option>
          <option value="high">Over ₹1,000</option>
        </select>
      </div>
      <div className="products" aria-live="polite">
        {matches.length ? (
          matches.map((p) => (
            <Card key={p.id + ":" + size} p={p} selected={size} />
          ))
        ) : (
          <p>Nothing matches these filters.</p>
        )}
      </div>
    </>
  );
}

export function Recent() {
  const { recent, clearRecent } = useCart();
  if (!recent.length) return null;
  return (
    <section aria-label="Recently viewed">
      <div className="row">
        <h2>Recently viewed</h2>
        <button onClick={clearRecent}>Clear history</button>
      </div>
      <div className="products">
        {recent.map((p) => (
          <Card key={p.id} p={p} />
        ))}
      </div>
    </section>
  );
}

"use client";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "./Store";
import { Icon } from "./Icon";
import { money, limit } from "@/lib/store";

export function Cart() {
  const { items, ready, products, live, change } = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lines = items
    .map((item) => ({ item, p: products.find((p) => p.id === item.id)! }))
    .filter((line) => line.p);
  async function order() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          lines.map(({ item, p }) => ({ ...item, price: p.price })),
        ),
      });
      const data = await res.json();
      if (res.ok) location.assign(data.url);
      else setError(data.error);
    } catch {
      setError("Unable to connect. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="narrow">
      <h1>Cart</h1>
      <div className="box glass">
        {!ready ? (
          "Loading cart…"
        ) : !lines.length ? (
          <>
            It’s empty.{" "}
            <Link className="inline" href="/shop">
              Browse the shop.
            </Link>
          </>
        ) : (
          <>
            {lines.map(({ item, p }) => {
              const label = p.name + " (" + item.size + ")";
              return (
                <article className="line row" key={label + p.id}>
                  <div>
                    <h3>{p.name}</h3>
                    <p className="muted">
                      Size {item.size} · {money(p.price)} each
                    </p>
                  </div>
                  <div className="quantity">
                    <button
                      disabled={busy}
                      aria-label={"Decrease " + label}
                      onClick={() => change(item, -1)}
                    >
                      −
                    </button>
                    {item.qty}
                    <button
                      disabled={busy || item.qty >= limit(p, item.size)}
                      aria-label={"Increase " + label}
                      onClick={() => change(item, 1)}
                    >
                      +
                    </button>
                    <button
                      className="remove"
                      disabled={busy}
                      aria-label={"Remove " + label}
                      onClick={() => change(item, -item.qty)}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              );
            })}
            <div className="row total" aria-live="polite">
              <strong>Total</strong>
              <strong>
                {money(
                  lines.reduce(
                    (total, { item, p }) => total + p.price * item.qty,
                    0,
                  ),
                )}
              </strong>
            </div>
            <button
              className="button checkout"
              disabled={!live || busy}
              onClick={order}
            >
              <Icon name="whatsapp" />
              {busy ? "Preparing order…" : "Continue to WhatsApp"}
            </button>
            <p className="muted">
              {live
                ? "We’ll save your cart as an inquiry. Send the message in WhatsApp to confirm availability and delivery. Pay by UPI only after confirmation."
                : "Ordering is currently unavailable. Your cart stays on this device."}
            </p>
            {error && <p role="alert">{error}</p>}
          </>
        )}
      </div>
    </div>
  );
}

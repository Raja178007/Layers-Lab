import { catalog } from "@/lib/db";
import { Icon } from "@/components/Icon";
import { Card, Recent } from "@/components/Products";
import Link from "next/link";
export default async function Home() {
  const products = await catalog();
  const categories = new Map(products.map((p) => [p.category, p.categoryName]));
  return (
    <>
      <section className="hero glass">
        <div
          className="art"
          role="img"
          aria-label="Folded navy hoodie over cream and olive sweatshirts"
        />
        <div className="copy">
          <div className="eyebrow">
            <Icon name="pin" /> Ludhiana, Punjab
          </div>
          <h1>
            Winter layers,
            <br />
            made easy.
          </h1>
          <p>
            Men’s hoodies and sweatshirts picked in Ludhiana. Pick a size, build
            your cart and order on WhatsApp.
          </p>
          <div className="chips">
            <span className="chip">
              <Icon name="payment" />
              Pay by UPI
            </span>
            <span className="chip">
              <Icon name="truck" />
              Delivery across Punjab
            </span>
            <span className="chip">
              <Icon name="exchange" />
              Exchange for wrong size or defects
            </span>
          </div>
        </div>
      </section>
      {products.length === 0 ? (
        <section>
          <h2>New styles coming soon</h2>
        </section>
      ) : (
        <>
          <section>
            <h2>Shop by category</h2>
            <div className="tiles">
              {[...categories].map(([slug, name]) => {
                const count = products.filter(
                  (p) => p.category === slug,
                ).length;
                return (
                  <Link
                    key={slug}
                    className={"tile glass " + slug}
                    href={"/categories/" + slug}
                  >
                    {["hoodies", "sweatshirts"].includes(slug) && (
                      <span className="art" />
                    )}
                    <h3>{name}</h3>
                    <small>
                      {count} {count === 1 ? "style" : "styles"}
                    </small>
                    <span className="round">
                      <Icon name="arrow" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
          <section>
            <div className="row">
              <h2>New in</h2>
              <Link className="inline" href="/shop">
                View all
              </Link>
            </div>
            <div className="products">
              {products.slice(0, 4).map((p) => (
                <Card p={p} key={p.id} />
              ))}
            </div>
          </section>
          <Recent />
        </>
      )}
    </>
  );
}

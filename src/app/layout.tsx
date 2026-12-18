import "./globals.css";
import { Store } from "@/components/Store";
import { catalog, db, whatsapp, instagram } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = {
  title: {
    default: "Layers Lab — Men’s winter wear",
    template: "%s · Layers Lab",
  },
  description:
    "Explore men’s hoodies and sweatshirts from Ludhiana with delivery across Punjab.",
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IN">
      <body>
        <Store
          products={await catalog()}
          phone={whatsapp}
          instagram={instagram}
          live={!!db && !!whatsapp}
        >
          {children}
        </Store>
      </body>
    </html>
  );
}

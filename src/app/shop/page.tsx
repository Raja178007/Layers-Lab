import { Listing } from "@/components/Products";
import { catalog } from "@/lib/db";
export const metadata = { title: "Shop" };
export default async function Page() {
  return <Listing title="All styles" products={await catalog()} />;
}

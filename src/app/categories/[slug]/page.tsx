import { catalog } from "@/lib/db";
import { Listing } from "@/components/Products";
import { notFound } from "next/navigation";
type Props = { params: Promise<{ slug: string }> };
async function category({ params }: Props) {
  const { slug } = await params;
  const items = (await catalog()).filter((p) => p.category === slug);
  if (!items.length) notFound();
  return items;
}
export async function generateMetadata(props: Props) {
  return { title: (await category(props))[0].categoryName };
}
export default async function Page(props: Props) {
  const items = await category(props);
  return <Listing title={items[0].categoryName} products={items} />;
}

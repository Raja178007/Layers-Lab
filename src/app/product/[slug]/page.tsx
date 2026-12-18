import { catalog } from "@/lib/db";
import { Card } from "@/components/Products";
import { notFound } from "next/navigation";
import Link from "next/link";
type Props = { params: Promise<{ slug: string }> };
async function product({ params }: Props) {
  const { slug } = await params;
  return (await catalog()).find((p) => p.id === slug) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const p = await product(props);
  return { title: p.name, description: p.description };
}
export default async function Page(props: Props) {
  const p = await product(props);
  return (
    <>
      <Link className="inline" href={"/categories/" + p.category}>
        ← {p.categoryName}
      </Link>
      <Card key={p.id} p={p} detail />
    </>
  );
}

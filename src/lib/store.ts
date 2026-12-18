export type Product = {
  id: string;
  name: string;
  category: string;
  categoryName: string;
  description: string;
  price: number;
  original?: number | null;
  badge: string;
  colors: string[];
  image?: string | null;
  sizes: string[];
  stock: Record<string, number>;
};
export type Item = { id: string; size: string; qty: number };
export const money = (value: number) => "₹" + value.toLocaleString("en-IN");
export function limit(p: Product, size: string) {
  return p.sizes.includes(size) ? Math.min(20, p.stock[size]) : 0;
}

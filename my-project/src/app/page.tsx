import { CATEGORIES } from "@/components/home/catalog";
import { HomeIndex } from "@/components/home/home-index";

/* ─────────────────────────────────────────────────────────
 * HOME · everything in this app, by category: the tips first, then
 * motion studies, WebGL and prototypes. ?c=<id> opens a category;
 * plain / is the tips.
 * ───────────────────────────────────────────────────────── */

export default async function Home({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const initial = CATEGORIES.some((category) => category.id === c) ? (c as string) : CATEGORIES[0].id;
  return <HomeIndex categories={CATEGORIES} initial={initial} />;
}

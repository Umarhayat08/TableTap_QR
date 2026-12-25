import { redirect } from "next/navigation";

export default async function RestaurantSlugRootPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect(`/r/${slug}/table/1`);
}

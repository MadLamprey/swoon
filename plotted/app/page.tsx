import { HomePageClient } from "@/components/HomePageClient";

type HomePageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Home({ searchParams }: HomePageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const demoValue = resolvedSearchParams?.demo;
  const isDemo =
    demoValue === "true" || (Array.isArray(demoValue) && demoValue.includes("true"));

  return <HomePageClient isDemo={isDemo} />;
}

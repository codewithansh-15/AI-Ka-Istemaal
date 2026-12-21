import type { Metadata } from "next";
import { getBlogsPersistent } from "@/lib/cloud-store";
import { BlogsView } from "@/components/BlogsView";

export const metadata: Metadata = {
  title: "Daily Blogs — AI Ka Istemaal (AKI)",
  description: "Daily engineering notes, AI insights, and project stories published on AI Ka Istemaal (AKI).",
};

export const dynamic = "force-dynamic";

export default async function BlogsPage() {
  const initialBlogs = await getBlogsPersistent();
  return <BlogsView initialBlogs={initialBlogs} />;
}

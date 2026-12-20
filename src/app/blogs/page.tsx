import type { Metadata } from "next";
import { listBlogs } from "@/lib/db";
import { BlogsView } from "@/components/BlogsView";

export const metadata: Metadata = {
  title: "Daily Blogs — AI Ka Istemaal (AKI)",
  description: "Daily engineering notes, AI insights, and project stories published on AI Ka Istemaal (AKI).",
};

export const dynamic = "force-dynamic";

export default function BlogsPage() {
  const initialBlogs = listBlogs();
  return <BlogsView initialBlogs={initialBlogs} />;
}

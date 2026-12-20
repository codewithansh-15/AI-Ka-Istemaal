"use client";

import { ResourceCollectionView } from "@/components/ResourceCollectionView";

export default function BookmarksPage() {
  return (
    <ResourceCollectionView
      eyebrow="Saved Library"
      title="Bookmarks & Resources"
      description="Curated bookmarks, architecture references, UI kits, and digital assets."
      domains={["bookmark", "digital_resource"]}
    />
  );
}

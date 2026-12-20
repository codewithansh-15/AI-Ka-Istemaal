"use client";

import { ResourceCollectionView } from "@/components/ResourceCollectionView";

export default function WebsitesPage() {
  return (
    <ResourceCollectionView
      eyebrow="Web Library"
      title="Websites"
      description="Curated portals, documentation hubs, and daily reading destinations."
      domains={["website"]}
    />
  );
}

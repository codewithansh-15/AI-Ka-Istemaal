"use client";

import { ResourceCollectionView } from "@/components/ResourceCollectionView";

export default function MyAppsPage() {
  return (
    <ResourceCollectionView
      eyebrow="Applications"
      title="My Apps"
      description="Curated cloud applications, development tools, and productivity suites."
      domains={["web_app", "dev_tool", "productivity_tool"]}
    />
  );
}

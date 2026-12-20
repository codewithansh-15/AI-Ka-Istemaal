"use client";

import { EngineeringMatrixHub } from "@/components/EngineeringMatrixHub";
import { useWorkspace } from "@/components/WorkspaceContext";

export default function SecurityMatrixPage() {
  const { notify, refreshAll } = useWorkspace();
  return <EngineeringMatrixHub onNotify={notify} onResourcesChanged={refreshAll} />;
}

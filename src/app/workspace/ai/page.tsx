import type { Metadata } from "next";
import { AiAssistantStudio } from "@/components/AiAssistantStudio";

export const metadata: Metadata = {
  title: "AI Command Studio",
};

export default function WorkspaceAiPage() {
  return <AiAssistantStudio />;
}

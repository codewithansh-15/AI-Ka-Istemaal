import { listTasks } from "@/lib/db";
import { getBlogsPersistent, getResourcesPersistent, isCloudBlobEnabled } from "@/lib/cloud-store";
import { LandingPage } from "@/components/LandingPage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [resources, blogs] = await Promise.all([getResourcesPersistent(), getBlogsPersistent()]);
  // Avoid booting local SQLite on Vercel cold starts when serving public landing page
  const tasks = isCloudBlobEnabled() ? [] : listTasks();

  const softwareLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "AI Ka Istemaal (AKI)",
    applicationCategory: "ProductivityApplication",
    operatingSystem: "Web",
    description:
      "Your Entire Digital World. One Command Center. Personal digital headquarters for apps, websites, projects, games, courses, tasks, and encrypted secrets.",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareLd) }}
      />
      <LandingPage
        resources={resources}
        blogs={blogs}
        tasks={tasks}
        goals={[]}
        events={[]}
        stats={{
          resourcesCount: resources.length,
          projectsCount: resources.filter((r) => r.domain === "software_project").length,
          coursesCount: resources.filter((r) => r.domain === "online_course").length,
          tasksOpenCount: tasks.filter((t) => t.status !== "done").length,
        }}
      />
    </>
  );
}

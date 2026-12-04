import type { Metadata } from "next";
import { Suspense } from "react";
import { readPublicDoc } from "@/lib/server-firestore";
import { SITE_NAME, firePreview } from "@/lib/previews";
import RequestView from "@/components/RequestView";

export async function generateMetadata(props: PageProps<"/fires/[id]">): Promise<Metadata> {
  const generic: Metadata = { title: "Fire – Tavernfire" };
  try {
    const { id } = await props.params;
    const preview = firePreview(id, await readPublicDoc(`requests/${encodeURIComponent(id)}`));
    if (!preview) return generic;
    return {
      title: `${preview.title} – Tavernfire`,
      description: preview.description,
      openGraph: {
        type: "article",
        siteName: SITE_NAME,
        title: preview.title,
        description: preview.description,
        images: preview.image ? [{ url: preview.image, width: 1200, height: 630 }] : undefined,
      },
      twitter: { card: "summary_large_image", title: preview.title, description: preview.description, images: preview.image ? [preview.image] : undefined },
    };
  } catch {
    return generic;
  }
}

export default function RequestPage(props: PageProps<"/fires/[id]">) {
  return (
    <main className="container">
      <Suspense fallback={<p className="muted page-note">Loading…</p>}>
        <RequestLoader params={props.params} />
      </Suspense>
    </main>
  );
}

async function RequestLoader({
  params,
}: {
  params: PageProps<"/fires/[id]">["params"];
}) {
  const { id } = await params;
  return <RequestView id={id} />;
}

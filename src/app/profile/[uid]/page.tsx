import type { Metadata } from "next";
import { Suspense } from "react";
import { readPublicDoc } from "@/lib/server-firestore";
import { SITE_NAME, profilePreview } from "@/lib/previews";
import ProfileView from "@/components/ProfileView";

export async function generateMetadata(props: PageProps<"/profile/[uid]">): Promise<Metadata> {
  const generic: Metadata = { title: "Profile – Tavernfire" };
  try {
    const { uid } = await props.params;
    const preview = profilePreview(await readPublicDoc(`users/${encodeURIComponent(uid)}`));
    if (!preview) return generic;
    return {
      title: `${preview.title} – Tavernfire`,
      description: preview.description,
      openGraph: { type: "profile", siteName: SITE_NAME, title: preview.title, description: preview.description },
      twitter: { card: "summary", title: preview.title, description: preview.description },
    };
  } catch {
    return generic;
  }
}

export default function ProfilePage(props: PageProps<"/profile/[uid]">) {
  return (
    <main className="container">
      <Suspense fallback={<p className="muted page-note">Loading…</p>}>
        <ProfileLoader params={props.params} />
      </Suspense>
    </main>
  );
}

async function ProfileLoader({ params }: { params: PageProps<"/profile/[uid]">["params"] }) {
  const { uid } = await params;
  return <ProfileView uid={uid} />;
}

import type { Metadata } from "next";
import { Pages } from "@/lib/pages";

// Link previews, the tab title and the Home Screen app come from the page's
// own settings. Shown to anyone a link is sent to, so they carry the page's
// name and title only, never anything from its updates.
export async function generateMetadata({
  params,
}: LayoutProps<"/[slug]">): Promise<Metadata> {
  const page = await Pages.find((await params).slug);
  if (page === null) return {};
  const description = `Updates on how ${page.name} is doing.`;
  return {
    // absolute: the product-wide " · Bedside News" suffix doesn't apply here.
    title: { absolute: page.title, template: `%s · ${page.title}` },
    description,
    openGraph: {
      type: "website",
      url: `/${page.slug}`,
      siteName: page.title,
      title: page.title,
      description,
    },
    twitter: { card: "summary_large_image", title: page.title, description },
    robots: { index: false, follow: false },
    // Home Screen app name on iPhone, and the installable app for this page.
    appleWebApp: { capable: true, title: page.name, statusBarStyle: "default" },
    manifest: `/${page.slug}/manifest.webmanifest`,
    icons: {
      icon: {
        url: `/${page.slug}/app-icon/favicon`,
        type: "image/png",
        sizes: "64x64",
      },
      apple: `/${page.slug}/app-icon/apple`,
    },
  };
}

export default function PageLayout({ children }: LayoutProps<"/[slug]">) {
  return children;
}

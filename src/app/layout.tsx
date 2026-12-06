import type { Metadata } from "next";
import "./globals.css";
import { readCollection } from "@/lib/storage";
import { SEED_DATA } from "@/lib/seed";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AppShell } from "@/components/AppShell";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  try {
    const site = await readCollection("site");
    return {
      title: {
        default: site.title || "BA8AKA · Signal & Craft",
        template: `%s · ${site.callsign || "BA8AKA"}`,
      },
      description: site.seo?.description || site.description,
      keywords: site.seo?.keywords || ["BA8AKA", "个人网站"],
      openGraph: {
        title: site.title || "BA8AKA · Signal & Craft",
        description: site.seo?.description || site.description,
        siteName: site.callsign || "BA8AKA",
        type: "website",
      },
    };
  } catch {
    return {
      title: "BA8AKA · Signal & Craft",
      description: SEED_DATA.site.description,
    };
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let site = SEED_DATA.site;
  try {
    site = await readCollection("site");
  } catch {}

  return (
    <html lang="zh-CN" className="dark" data-accent="amber" suppressHydrationWarning>
      <body className="antialiased min-h-screen">
        <ThemeProvider initialSite={site}>
          <AppShell>{children}</AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}

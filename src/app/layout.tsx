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

  const introGuardScript = `(function(){try{if(location.pathname==="/"&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&!sessionStorage.getItem("ba8aka_intro_seen_v2")){document.documentElement.classList.add("ba-intro-pending");setTimeout(function(){document.documentElement.classList.remove("ba-intro-pending");},2500);}}catch(e){}})();`;
  const introGuardStyle = `html.ba-intro-pending{background:#03060c;overflow:hidden}html.ba-intro-pending::before{content:"";position:fixed;inset:0;z-index:115;background:#03060c;pointer-events:none}`;

  return (
    <html lang="zh-CN" className="dark" data-accent="amber" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#0a0a0c" />
        <meta name="color-scheme" content="dark light" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <style dangerouslySetInnerHTML={{ __html: introGuardStyle }} />
        <script dangerouslySetInnerHTML={{ __html: introGuardScript }} />
      </head>
      <body className="antialiased min-h-screen">
        <ThemeProvider initialSite={site}>
          <AppShell>{children}</AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}

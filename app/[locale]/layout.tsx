import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Be_Vietnam_Pro, Geist } from "next/font/google";
import { Toaster } from "sonner";
import { Header } from "@/components/layout/header";
import { InlineScript } from "@/components/layout/inline-script";
import { Overlays } from "@/components/layout/overlays";
import { PreferencesSync } from "@/components/layout/preferences-sync";
import { BottomNav } from "@/components/navigation/bottom-nav";
import { Sidebar } from "@/components/navigation/sidebar";
import { Providers } from "@/components/providers";
import { TooltipProvider } from "@/components/ui/tooltip";
import { routing } from "@/i18n/routing";
import { appUrl } from "@/lib/app-url";
import { preferencesScript } from "@/lib/preferences-script";
import "../globals.css";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    metadataBase: new URL(appUrl()),
    title: { default: `Pi YouTube · ${t("slogan")}`, template: "%s · Pi YouTube" },
    description: t("description"),
    applicationName: "Pi YouTube",
  };
}

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0f0c" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  const t = await getTranslations("header");

  return (
    <html
      lang={locale}
      className={`${beVietnam.variable} ${geist.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <InlineScript html={preferencesScript} />
      </head>
      <body className="font-sans">
        <NextIntlClientProvider>
          <Providers>
            <TooltipProvider delayDuration={300}>
              <PreferencesSync />
              <a
                href="#main"
                className="sr-only z-50 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
              >
                {t("skip")}
              </a>
              <Header />
              <Sidebar />
              <main
                id="main"
                tabIndex={-1}
                className="pb-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom))] outline-none md:pl-(--rail-w)"
              >
                <div className="min-h-[calc(100dvh-var(--header-h)-var(--bottom-nav-h))] bg-surface px-4 py-6 sm:px-6 md:rounded-tl-3xl lg:px-8 lg:py-8">
                  {children}
                </div>
              </main>
              <BottomNav />
              <Overlays />
            </TooltipProvider>
          </Providers>
        </NextIntlClientProvider>
        <Toaster
          position="bottom-center"
          offset={{ bottom: "calc(var(--bottom-nav-h) + 1rem)" }}
          mobileOffset={{ bottom: "calc(var(--bottom-nav-h) + 1rem)" }}
          toastOptions={{
            className:
              "!rounded-xl !border-border !bg-surface-elevated !font-sans !text-foreground",
          }}
        />
      </body>
    </html>
  );
}

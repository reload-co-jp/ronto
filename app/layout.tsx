import type { Metadata, Viewport } from "next"
import { GoogleAnalytics } from "@/components/layout/GoogleAnalytics"
import { SiteFooter } from "@/components/layout/SiteFooter"
import { SiteHeader } from "@/components/layout/SiteHeader"
import { JsonLd } from "@/components/ui/primitives"
import { pageMetadata, publisherJsonLd } from "@/lib/seo"
import { showDrafts, site } from "@/lib/site"
import "./global.css"

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  ...pageMetadata({ description: site.description, path: "/" }),
  alternates: {
    canonical: "/",
    types: { "application/rss+xml": "/feed.xml" },
  },
  title: {
    default: `${site.name}（${site.alternateName}）｜${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  applicationName: site.name,
  publisher: site.publisher.name,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
  },
}

export const viewport: Viewport = {
  themeColor: "#f8f5ee",
  width: "device-width",
  initialScale: 1,
}

const RootLayout = ({ children }: { children: React.ReactNode }) => (
  <html lang="ja">
    <head>
      {/* フォントは Google Fonts から配信（日本語フォントの分割ファイルを成果物に含めない） */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="preconnect"
        href="https://fonts.gstatic.com"
        crossOrigin="anonymous"
      />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@500;700&family=Zen+Old+Mincho:wght@700&display=swap"
      />
      {/* Google AdSense（本番ビルドのみ） */}
      {!showDrafts && (
        <script
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${site.adsenseClientId}`}
          crossOrigin="anonymous"
        />
      )}
    </head>
    <body>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <GoogleAnalytics />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: site.name,
          alternateName: site.alternateName,
          url: site.url,
          description: site.description,
          inLanguage: "ja",
          publisher: publisherJsonLd,
        }}
      />
    </body>
  </html>
)
export default RootLayout

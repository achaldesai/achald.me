import type { Metadata, Viewport } from "next";
import { Anek_Latin } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { profile, site } from "@/lib/data";
import "./globals.css";

const anek = Anek_Latin({
  variable: "--font-anek",
  subsets: ["latin"],
  axes: ["wdth"],
});

const title = `${profile.name}, ${profile.roleTarget}`;
const description =
  "Backend engineer in Mumbai, 6+ years in production with Node.js, TypeScript and AWS. See the work, and try to break a live model of a trading system.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: title, template: `%s, ${profile.name}` },
  description,
  authors: [{ name: profile.name, url: site.url }],
  openGraph: {
    type: "profile",
    url: "/",
    siteName: profile.name,
    title,
    description,
    firstName: "Achal",
    lastName: "Desai",
  },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = {
  themeColor: "#083338",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${anek.variable} antialiased`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}

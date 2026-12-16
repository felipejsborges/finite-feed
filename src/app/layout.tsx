import type { Metadata, Viewport } from "next";
import { Literata, Schibsted_Grotesk } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

/** Interface and headlines: a grotesque drawn for a news publisher. */
const schibsted = Schibsted_Grotesk({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
});

/** Summaries and other reading text: designed for long reading on screens. */
const literata = Literata({
  variable: "--font-literata",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Finite Feed",
  description: "A feed that ends. Read what matters, then get on with your day.",
};

export const viewport: Viewport = {
  themeColor: "#eef1f4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${schibsted.variable} ${literata.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-6 pb-16">{children}</main>
        <Toaster position="bottom-center" theme="light" />
      </body>
    </html>
  );
}

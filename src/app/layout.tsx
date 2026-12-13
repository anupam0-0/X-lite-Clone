import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "next-themes";
import Navbar from "@/components/Navbar";
import { Toaster } from "react-hot-toast";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "X-lite — Short posts & conversations",
    template: "%s | X-lite",
  },
  description:
    "X-lite is a fast, minimal social feed for sharing short posts, photography, and real-time conversations.",
  openGraph: {
    title: "X-lite — Short posts & conversations",
    description:
      "Fast, minimal social feed for sharing short posts, photography, and real-time conversations.",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <head>
          <link rel="preconnect" href="https://images.unsplash.com" />
          <link rel="preconnect" href="https://s3.eu-central-003.backblazeb2.com" />
        </head>
        <body
          className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}
        >
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <div className="min-h-screen flex flex-col">
              <Navbar />
              <main className="flex-1 py-6">
                <div className="max-w-[1800px] mx-auto px-4 sm:px-6">
                  {children}
                </div>
              </main>
            </div>
            <Toaster
              position="bottom-center"
              toastOptions={{
                duration: 2800,
                style: {
                  background: "hsl(var(--popover))",
                  color: "hsl(var(--popover-foreground))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "9999px",
                  fontSize: "0.875rem",
                  padding: "8px 16px",
                },
              }}
            />
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}

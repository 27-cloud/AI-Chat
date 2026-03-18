import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import QueryClientProvider from "@/components/QueryClientProvider";
import ToastProvider from "@/components/ToastProvider";
import AppShell from "@/components/AppShell";

export const metadata: Metadata = {
  title: "AI Chat",
  description: "基于DeepSeek的AI对话应用",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <QueryClientProvider>
        <html lang="en">
          <body className="antialiased">
            <AppShell>{children}</AppShell>
            <ToastProvider />
          </body>
        </html>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

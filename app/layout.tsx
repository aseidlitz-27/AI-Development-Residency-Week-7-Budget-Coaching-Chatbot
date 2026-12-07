import type { Metadata, Viewport } from "next";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v14-appRouter";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import theme from "./theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Budget Coach — a calm money coach for ADHD",
  description:
    "A Closed-RAG budgeting coach for adults with ADHD. It answers only from your own financial data and a curated ADHD-budgeting knowledge base — never the open web.",
};

export const viewport: Viewport = {
  themeColor: "#00695f",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <AppRouterCacheProvider>
          <ThemeProvider theme={theme}>
            <CssBaseline />
            {children}
          </ThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}

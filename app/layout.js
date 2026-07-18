// Import the Inter font helper from Next.js for optimized font loading
import { Inter } from "next/font/google";
// Global CSS for the app (Tailwind + custom styles)
import "./globals.css";
// Clerk provider for authentication and session handling
import { ClerkProvider } from "@clerk/nextjs";
// Toaster for toast notifications (sonner library)
import { Toaster } from "sonner";
// Site header component
import Header from "@/components/header";
// Dark theme preset for Clerk appearance
import { dark } from "@clerk/themes";
// Theme provider wrapper for toggling light/dark etc.
import { ThemeProvider } from "@/components/theme-provider";

// Configure the Inter font subset to include latin characters
const inter = Inter({ subsets: ["latin"] });

// Metadata used by Next.js (page title/description)
export const metadata = {
  title: "Doctors Appointment App",
  description: "Connect with doctors anytime, anywhere",
};

// Root layout component that wraps every page of the app.
// `children` is the rendered page content provided by Next.js.
export default function RootLayout({ children }) {
  return (
    // ClerkProvider wraps the app to provide authentication context
    <ClerkProvider
      appearance={{
        // Use Clerk's dark base theme for auth components
        baseTheme: dark,
      }}
    >
      {/*
        The HTML element. `suppressHydrationWarning` avoids a React
        hydration warning when server/client markup differ slightly.
      */}
      <html lang="en" suppressHydrationWarning>
        <head>
          {/* Favicon shown in the browser tab */}
          <link rel="icon" href="/logo.png" sizes="any" />
        </head>
        {/*
          Body gets the Inter font class for consistent typography across pages.
          Using template string lets Next inject the optimized font class.
        */}
        <body className={`${inter.className}`}>
          {/*
            ThemeProvider controls theme state (class attribute, default dark,
            follows system when `enableSystem` is true, and disables transition
            on theme change for a smoother UX.
          */}
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            {/* Global header/navigation */}
            <Header />

            {/* Main page content injected by Next.js routes */}
            <main className="min-h-screen">{children}</main>

            {/* Toast notifications. `richColors` enables colored toasts */}
            <Toaster richColors />

            {/* Simple footer shown on every page */}
            <footer className="bg-muted/50 py-12">
              <div className="container mx-auto px-4 text-center text-gray-200">
                <p>Made with 🤍 by Yash Padme</p>
              </div>
            </footer>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}

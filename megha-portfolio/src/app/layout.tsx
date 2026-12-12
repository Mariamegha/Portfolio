import type { Metadata, Viewport } from "next";
import { Great_Vibes, JetBrains_Mono, Manrope, Unbounded } from "next/font/google";
import "./globals.css";

const unbounded = Unbounded({ subsets: ["latin"], variable: "--font-unbounded", weight: ["300", "400", "600", "800"] });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const script = Great_Vibes({ subsets: ["latin"], variable: "--font-script", weight: "400" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", weight: ["400", "600"] });

export const metadata: Metadata = {
  title: "Maria Megha L — Megha's Digital Universe",
  description:
    "Interactive 3D portfolio of Maria Megha L — Software Engineer, Full Stack Developer and AI/ML Engineer. SDE Intern at Amazon, DevOps Intern at Zoho.",
  openGraph: {
    title: "Maria Megha L — Megha's Digital Universe",
    description: "Beyond Code. Building What's Next. Explore an interactive 3D portfolio.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#050507",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${unbounded.variable} ${manrope.variable} ${jetbrains.variable} ${script.variable}`}>
      <body>
        <noscript>
          <div style={{ padding: 24 }}>
            Maria Megha L — Software Engineer. This interactive portfolio needs JavaScript. Resume:{" "}
            <a href="/resume/Maria-Megha-L-Resume.pdf">download PDF</a>.
          </div>
        </noscript>
        {children}
      </body>
    </html>
  );
}

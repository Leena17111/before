import "@fontsource-variable/dm-sans";
import "@fontsource/lora/500.css";
import "./style.css";
export const metadata = {
  manifest: "/manifest.webmanifest",
  icons: { icon: "/192.png" },
  title: "Before • Life maintenance",
  description: "Before it breaks. Before it costs. Before you forget.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";

// Private links sent by the bot or a merchant. Keep them out of search results.
export const metadata: Metadata = {
  title: "Identity check",
  description: "Verify your identity with Infinitswap.",
  robots: { index: false, follow: false },
};

export default function KycLayout({ children }: { children: React.ReactNode }) {
  return children;
}

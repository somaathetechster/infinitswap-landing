import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Recover your account",
  description: "Move your Infinitswap account to a new WhatsApp number.",
  robots: { index: false, follow: false },
};

export default function RecoveryLayout({ children }: { children: React.ReactNode }) {
  return children;
}

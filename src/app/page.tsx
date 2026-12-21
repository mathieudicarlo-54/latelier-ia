import type { Metadata } from "next";
import AtelierApp from "@/components/AtelierApp";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return <AtelierApp />;
}

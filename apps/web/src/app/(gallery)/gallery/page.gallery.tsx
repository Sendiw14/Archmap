import type { Metadata } from "next";
import { Gallery } from "../../../components/gallery/gallery";

export const metadata: Metadata = {
  title: "Component gallery",
  robots: { index: false, follow: false },
};

export default function GalleryPage() {
  return <Gallery />;
}

import ScrollStory from "@/components/home/ScrollStory";

// Scroll-scrubbed cinematic clips: perception → latent → always-on.
const CLIPS = [
  { src: "/videos/perception.mp4", poster: "/videos/perception.jpg" },
  { src: "/videos/latent.mp4", poster: "/videos/latent.jpg" },
  { src: "/videos/always.mp4", poster: "/videos/always.jpg" },
];

export default function Home() {
  return (
    <div className="w-full relative bg-black sm:-mt-28">
      <ScrollStory clips={CLIPS} />
    </div>
  );
}

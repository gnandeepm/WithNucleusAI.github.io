import Nucleus from "@/components/home/Nucleus";

// Bright, uplifting, MidJourney-beautiful clips crossfaded by scroll.
const CLIPS = [
  { src: "/videos/dawn.mp4", poster: "/videos/dawn.jpg" },
  { src: "/videos/meadow.mp4", poster: "/videos/meadow.jpg" },
  { src: "/videos/water.mp4", poster: "/videos/water.jpg" },
  { src: "/videos/sky.mp4", poster: "/videos/sky.jpg" },
];

export default function Home() {
  return (
    <div className="w-full relative sm:-mt-28">
      <Nucleus clips={CLIPS} />
    </div>
  );
}

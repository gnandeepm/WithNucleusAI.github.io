import Nucleus from "@/components/home/Nucleus";

// Abstract, monochrome, filmic clips scrubbed by scroll behind the editorial layout.
const CLIPS = [
  { src: "/videos/flow.mp4", poster: "/videos/flow.jpg" },
  { src: "/videos/lattice.mp4", poster: "/videos/lattice.jpg" },
  { src: "/videos/chrome.mp4", poster: "/videos/chrome.jpg" },
  { src: "/videos/bloom.mp4", poster: "/videos/bloom.jpg" },
];

export default function Home() {
  return (
    <div className="w-full relative sm:-mt-28">
      <Nucleus clips={CLIPS} />
    </div>
  );
}

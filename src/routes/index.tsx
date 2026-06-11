import { createFileRoute } from "@tanstack/react-router";
import { Toaster } from "@/components/ui/sonner";
import Dictation from "@/components/Dictation";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Parakeet Flow — Local Voice Dictation" },
      {
        name: "description",
        content:
          "A private, WhisperFlow-style dictation app that transcribes your voice using your local Parakeet TDT server.",
      },
      { property: "og:title", content: "Parakeet Flow — Local Voice Dictation" },
      {
        property: "og:description",
        content:
          "Hold to talk, get instant transcripts copied to your clipboard — powered entirely by your local Parakeet server.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <>
      <Dictation />
      <Toaster richColors position="top-center" />
    </>
  );
}

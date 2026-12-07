import Bottle from "@/components/Bottle";
import Creature from "@/components/Creature";

// What Message In A Bottle is and what it's for. Used by the welcome popup,
// the About screen in Settings, and (in the same words) public/about.html.

export default function AboutContent() {
  return (
    <div className="text-left">
      <p className="text-[15px] text-cyan-50/80 leading-relaxed">
        A quiet place to share a thought with a stranger, and to find thoughts from others. No names, no profiles, no
        replies. Just words, carried by the sea.
      </p>

      <h3 className="mt-6 mb-3 text-xs uppercase tracking-widest text-cyan-200/50">How it works</h3>
      <ul className="space-y-4">
        <li className="flex gap-3">
          <Bottle className="w-5 h-8 shrink-0 mt-0.5" glass="text-cyan-200/70" />
          <p className="text-sm text-cyan-100/70 leading-relaxed">
            <span className="text-cyan-50/90">Cast.</span> Write what's on your mind, choose how it feels, and throw it
            into the ocean. Nobody will know it was you.
          </p>
        </li>
        <li className="flex gap-3">
          <Creature kind="shell" className="w-6 h-6 shrink-0" />
          <p className="text-sm text-cyan-100/70 leading-relaxed">
            <span className="text-cyan-50/90">The Shore.</span> Each day a few things wash up for you: bottles from people
            somewhere out there, and a couple of sea creatures written by the app. Read them, then let them go.
          </p>
        </li>
        <li className="flex gap-3">
          <Creature kind="starfish" className="w-6 h-6 shrink-0" />
          <p className="text-sm text-cyan-100/70 leading-relaxed">
            <span className="text-cyan-50/90">Gone by tomorrow.</span> Your shore clears at midnight, and every message is
            deleted within a day. Nothing piles up.
          </p>
        </li>
      </ul>

      <h3 className="mt-6 mb-2 text-xs uppercase tracking-widest text-cyan-200/50">What it's for</h3>
      <p className="text-sm text-cyan-100/70 leading-relaxed">
        Saying the thing you can't say out loud. Letting go of a worry. Sharing a small joy. Feeling, for a moment, that
        someone else out there understands.
      </p>

      <h3 className="mt-6 mb-2 text-xs uppercase tracking-widest text-cyan-200/50">What it isn't</h3>
      <ul className="text-sm text-cyan-100/70 leading-relaxed space-y-1.5 list-disc pl-5 marker:text-cyan-200/40">
        <li>
          <span className="text-cyan-50/90">Not a chat.</span> No contact details of any kind: messages that share them are
          blocked, and repeated tries get a device banned.
        </li>
        <li>
          <span className="text-cyan-50/90">Not a crisis service.</span> If you're struggling, there's a help line for
          your country in Settings.
        </li>
        <li>
          <span className="text-cyan-50/90">For adults only.</span> You must be 18 or older.
        </li>
      </ul>
    </div>
  );
}

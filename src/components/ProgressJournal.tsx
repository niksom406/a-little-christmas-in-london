"use client";

import { useEffect, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import { christmasConfig } from "@/config/christmas-config";
import { ACTIVITIES, PLACE, count, suggestions } from "@/features/journal/activities";
import { usePhotos } from "@/features/photos/photo-store";
import { useAvatar } from "@/features/avatar/avatar-store";
import { AVATARS } from "@/worlds/MiniatureLondon/avatar/builds";
import { useFilm } from "@/film/film-store";
import { useExperience, type SceneId } from "@/store/experience-store";
import { useLondon } from "@/store/london-store";
import { useMarket } from "@/store/market-store";
import { useVillage } from "@/store/village-store";
import { PLACES } from "@/worlds/WinterVillage/plan";
import { DISTRICTS } from "@/worlds/MiniatureLondon/plan";
import { PaperDialog } from "./PaperDialog";
import { goTo } from "./WorldControls";

/** The Christmas journal: a little storybook of what happened, not a list of chores. */
export function ProgressJournal() {
  const { journalOpen, setJournalOpen } = useExperience();
  return <AnimatePresence>{journalOpen && <Journal key="journal" onClose={() => setJournalOpen(false)} />}</AnimatePresence>;
}

function Journal({ onClose }: { onClose: () => void }) {
  const { completed, scene, resetAll, setPrompt } = useExperience();
  const { who, choose } = useAvatar();
  const found = useFinds();
  const next = suggestions(completed, scene);
  const story = ACTIVITIES.filter((a) => completed.includes(a.id));
  const places = [...new Set(story.map((a) => a.scene))];

  const visit = (to: SceneId, what?: string) => {
    onClose();
    if (to !== scene) goTo(to);
    else if (what) setPrompt(what);
  };

  return (
    <PaperDialog label="Christmas journal" onClose={onClose} className="max-w-[880px] p-0 text-left">
      <button onClick={onClose} aria-label="Close journal" className="absolute right-2 top-2 z-10 grid h-11 w-11 place-items-center rounded-full text-2xl text-[#A92332] hover:bg-[#A92332]/10">
        ×
      </button>
      <div className="grid font-serif md:grid-cols-2">
        <section className="px-6 pb-5 pt-7 sm:px-9 md:border-r md:border-[#A92332]/15 md:pb-9">
          <h2 className="pr-8 text-[30px] italic leading-tight">My Christmas journal</h2>
          {story.length === 0 ? (
            <p className="mt-4 text-[19px] leading-relaxed">The first page is still blank. It fills itself in as you go.</p>
          ) : (
            places.map((p) => (
              <div key={p} className="mt-4">
                <h3 className="text-[17px] italic text-[#A92332]">{PLACE[p]}</h3>
                <ul className="mt-0.5">
                  {story
                    .filter((a) => a.scene === p)
                    .map((a) => (
                      <li key={a.id} className="flex gap-2.5 py-0.5 text-[18px] leading-snug">
                        <Star /> {a.done}
                      </li>
                    ))}
                </ul>
              </div>
            ))
          )}
        </section>

        <section className="px-6 pb-7 pt-2 sm:px-9 md:pt-8">
          <Part title="Found along the way">
            {found.length ? <p className="text-[18px] leading-relaxed">{found.join(" · ")}</p> : <p className="text-[18px] leading-relaxed">Nothing yet. Small things are hiding in every world.</p>}
          </Part>

          {next.length > 0 && (
            <Part title="Where to next">
              <ul>
                {next.map((a) => (
                  <li key={a.id}>
                    <button onClick={() => visit(a.scene, a.todo)} className="group flex min-h-11 w-full items-center gap-3 border-b border-[#3b2a1a]/12 py-1.5 text-left text-[18px] leading-snug focus-visible:outline-2 focus-visible:outline-[#A92332]">
                      <span className="flex-1 group-hover:text-[#A92332]">{a.todo}</span>
                      <span className="shrink-0 text-[15px] italic text-[#6b4a2e]">{a.scene === scene ? "right here" : PLACE[a.scene]?.replace("The ", "")}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Part>
          )}

          {who && (
            <Part title={christmasConfig.avatar.change}>
              <div className="mt-1 flex flex-wrap gap-2">
                {AVATARS.map((id) => (
                  <button key={id} className={`paper-choice ${who === id ? "is-on" : ""}`} aria-pressed={who === id} onClick={() => choose(id)}>
                    {christmasConfig.avatar[id].do}
                  </button>
                ))}
              </div>
            </Part>
          )}

          <button
            onClick={() => {
              if (!confirm("Start the whole Christmas journey again? Your progress is cleared and the tree is bare again. Your photographs are kept.")) return;
              resetAll();
              useFilm.getState().clear();
              useVillage.getState().forget();
              useMarket.getState().forget();
              useLondon.getState().forget();
              // back to the opening, over a city that is waiting to be lit again
              useLondon.setState({ from: "welcome" });
              const { engine } = useLondon.getState();
              engine?.dim();
              engine?.welcome();
              onClose();
            }}
            className="paper-link mt-5"
          >
            Start the journey again
          </button>
        </section>
      </div>
    </PaperDialog>
  );
}

/** Hidden things and keepsakes, only those really found. */
function useFinds() {
  const { stars, openedGifts } = useExperience();
  const places = useVillage((s) => s.found.length);
  const lit = useLondon((s) => s.lit.length);
  const bag = useMarket((s) => Object.values(s.bag).reduce((a, b) => a + b, 0));
  const { photos, load } = usePhotos();
  useEffect(() => void load(), [load]);
  const some = (n: number, one: string, many: string) => (n ? `${count(n)} ${n === 1 ? one : many}` : null);
  const of = (n: number, all: number, things: string) => (n ? `${n === all ? "all" : `${count(n)} of the`} ${count(all)} ${things}` : null);
  return [
    // counted from the config: an older save may hold presents that are no longer there
    some(christmasConfig.gifts.filter((g) => openedGifts.includes(g.id)).length, "present opened", "presents opened"),
    some(stars.length, "hidden star", "hidden stars"),
    places === PLACES.length ? "every place in the village" : some(places, "village doorstep", "village doorsteps"),
    of(lit, DISTRICTS.length, "London lights"),
    some(bag, "thing in the market bag", "things in the market bag"),
    some(photos.length, "photograph", "photographs"),
  ].filter((x): x is string => !!x);
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-5 first:mt-0">
      <h3 className="mb-1.5 text-[21px] italic text-[#A92332]">{title}</h3>
      {children}
    </div>
  );
}

const Star = () => (
  <svg viewBox="0 0 20 20" width="15" height="15" className="mt-[5px] shrink-0" aria-hidden="true">
    <path d="M10 1.5l2.5 5.6 6 .6-4.5 4 1.3 6L10 14.6l-5.3 3.1 1.3-6-4.5-4 6-.6z" fill="#C9973F" />
  </svg>
);

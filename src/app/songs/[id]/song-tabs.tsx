import { fullTabAnchor, fullTabOf, fullTabTex, practiceTab, type TabSlice } from '@/content/full-tab';
import { fullTabWords, practiceTabWords } from '@/content/song-words';
import type { SongMeta } from '@/content/types';
import { mdxComponents } from '@/widgets/mdx-components';
import type { SONG_TAB_NAMES } from '@/widgets/names';
import { TabPlayer } from '@/widgets/TabPlayer';

interface PracticeTabProps extends TabSlice {
  title: string;
  speed?: number;
  /** Something to improvise over, rather than to play note for note. */
  backing?: boolean;
}

/** What a song's page can use: every widget, and its own tab, whole or in parts. */
export function songComponents(song: SongMeta) {
  const songTabs = {
    FullTab({ arrangement }: { arrangement: string }) {
      const tab = fullTabOf(song, arrangement);
      return (
        <div id={fullTabAnchor(arrangement)} className="scroll-mt-24">
          <TabPlayer title={`${song.title}: the whole thing`} tex={fullTabTex(tab)} hand={tab.hand} speed={tab.speed} words={fullTabWords(song, arrangement)} />
        </div>
      );
    },
    PracticeTab({ title, speed = 60, backing, ...slice }: PracticeTabProps) {
      return <TabPlayer title={title} speed={speed} backing={backing} loop {...practiceTab(song, slice)} words={practiceTabWords(song, slice)} />;
    },
  } satisfies Record<(typeof SONG_TAB_NAMES)[number], unknown>;
  return { ...mdxComponents, ...songTabs };
}

import { useEffect, useRef } from 'react';
import { useT } from '../../app/context';
import { useTranscript, useVideoTime } from '../../app/useTranscript';
import { activeLine, type TranscriptLine } from '../../lib/transcript';
import { formatTime } from '../../lib/time';
import { Failure } from '../Failure';
import { Icon } from '../Icon';

type Seek = (s: number) => void;

// The expanded description's "Transcripción" block, as on YouTube.
export function TranscriptSection({ onOpen }: { onOpen: () => void }) {
  const t = useT();
  return (
    <section className="transcript-section" data-testid="transcript-section">
      <h3>{t('watch.transcript')}</h3>
      <p>{t('watch.transcriptHint')}</p>
      <button
        className="transcript-open"
        data-testid="transcript-open"
        onClick={(e) => (e.stopPropagation(), onOpen())}
      >
        {t('watch.showTranscript')}
      </button>
    </section>
  );
}

// Keeps the line being spoken in view inside the panel, never scrolling the page.
function useFollow(active: number) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = box.current;
    const line = list?.children[active] as HTMLElement | undefined;
    if (list && line) list.scrollTop = line.offsetTop - list.offsetTop - list.clientHeight / 3;
  }, [active]);
  return box;
}

function Lines({ lines, onSeek }: { lines: TranscriptLine[]; onSeek: Seek }) {
  const active = activeLine(lines, useVideoTime());
  const box = useFollow(active);
  return (
    <div className="transcript-lines" ref={box}>
      {lines.map((l, i) => (
        <button
          key={i}
          className={`transcript-line${i === active ? ' active' : ''}`}
          data-start={l.start}
          onClick={() => onSeek(l.start)}
        >
          <span className="transcript-time">{formatTime(l.start)}</span>
          <span className="transcript-text">{l.text}</span>
        </button>
      ))}
    </div>
  );
}

function Body({ id, onSeek }: { id: string; onSeek: Seek }) {
  const lines = useTranscript(id);
  if (lines.state === 'failed') return <Failure reason={lines.reason} retry={lines.retry} />;
  if (lines.state === 'loading') return <div className="spinner" />;
  return <Lines lines={lines.data} onSeek={onSeek} />;
}

// YouTube's transcript panel: timestamped lines that seek the video, the current one marked.
export function TranscriptPanel({ id, onSeek, onClose }: { id: string; onSeek: Seek; onClose: () => void }) {
  const t = useT();
  return (
    <section className="transcript-panel" data-testid="transcript-panel">
      <header>
        <h2>{t('watch.transcript')}</h2>
        <button className="icon-btn" aria-label={t('watch.closeTranscript')} onClick={onClose}>
          <Icon name="close" />
        </button>
      </header>
      <Body id={id} onSeek={onSeek} />
    </section>
  );
}

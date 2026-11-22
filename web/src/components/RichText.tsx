import { runs, type Run } from '../lib/text';

function RunView({ run, onSeek }: { run: Run; onSeek?: (s: number) => void }) {
  if (run.kind === 'url')
    return (
      <a href={run.text} target="_blank" rel="noreferrer noopener" className="link">
        {run.text}
      </a>
    );
  if (run.kind === 'time' && onSeek)
    return (
      <button className="link" onClick={() => onSeek(run.seconds)}>
        {run.text}
      </button>
    );
  return <span>{run.text}</span>;
}

// Plain text with its links and timestamps made clickable. External links open outside the app.
export function RichText({ text, onSeek }: { text: string; onSeek?: (s: number) => void }) {
  return (
    <>
      {runs(text).map((r, i) => (
        <RunView key={i} run={r} onSeek={onSeek} />
      ))}
    </>
  );
}

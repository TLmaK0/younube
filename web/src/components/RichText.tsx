import { Link } from 'react-router-dom';
import { runs, type Run } from '../lib/text';

function TagLink({ tag, text }: { tag: string; text: string }) {
  return (
    <Link to={`/hashtag/${encodeURIComponent(tag)}`} className="link">
      {text}
    </Link>
  );
}

function RunView({ run, onSeek }: { run: Run; onSeek?: (s: number) => void }) {
  if (run.kind === 'url')
    return (
      <a href={run.text} target="_blank" rel="noreferrer noopener" className="link">
        {run.text}
      </a>
    );
  if (run.kind === 'hashtag') return <TagLink tag={run.tag} text={run.text} />;
  if (run.kind === 'time' && onSeek)
    return (
      <button className="link" onClick={(e) => (e.stopPropagation(), onSeek(run.seconds))}>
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

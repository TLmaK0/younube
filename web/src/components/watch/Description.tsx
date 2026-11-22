import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { VideoDetails } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { preview } from '../../lib/watch';
import { RichText } from '../RichText';
import { Chapters } from './Chapters';
import { TranscriptSection } from './Transcript';

type Seek = (s: number) => void;
interface Props {
  video: VideoDetails;
  onSeek: Seek;
  onTranscript: () => void;
}

// "1839 M de visualizaciones  hace 17 a  #Tag #Tag" — the full count and date once expanded.
function useViews(video: VideoDetails, open: boolean): string | undefined {
  const t = useT();
  const compact = video.compactViews && t('watch.viewsShort', { n: video.compactViews });
  return open ? video.views : (video.shortViews ?? compact ?? video.views);
}

function Meta({ video, open }: { video: VideoDetails; open: boolean }) {
  const views = useViews(video, open);
  return (
    <p className="description-meta">
      {[views, open ? video.published : video.relative].filter(Boolean).join('  ')}
      {'  '}
      {(video.hashtags ?? []).map((tag) => (
        <Link
          key={tag}
          to={`/hashtag/${encodeURIComponent(tag.slice(1))}`}
          className="tag"
          onClick={(e) => e.stopPropagation()}
        >
          {tag}
        </Link>
      ))}
    </p>
  );
}

function Collapsed({ video, onSeek }: { video: VideoDetails; onSeek: Seek }) {
  const t = useT();
  const { text, cut } = preview(video.description);
  return (
    <div className="description-text">
      <RichText text={text} onSeek={onSeek} />
      {cut && <span className="description-more">{t('watch.more')}</span>}
    </div>
  );
}

function Expanded({ video, onSeek, onTranscript, close }: Props & { close: () => void }) {
  const t = useT();
  return (
    <>
      <div className="description-text">
        <RichText text={video.description} onSeek={onSeek} />
      </div>
      {video.chapters && <Chapters chapters={video.chapters} onSeek={onSeek} />}
      <TranscriptSection onOpen={onTranscript} />
      <button className="description-toggle" onClick={(e) => (e.stopPropagation(), close())}>
        {t('watch.less')}
      </button>
    </>
  );
}

// YouTube's grey description box: a few lines with "...más" inline; a click opens it whole.
export function Description(props: Props) {
  const { video, onSeek } = props;
  const [open, setOpen] = useState(false);
  return (
    <div
      className={`description${open ? ' open' : ''}`}
      data-testid="description"
      onClick={() => setOpen(true)}
    >
      <Meta video={video} open={open} />
      {open ? (
        <Expanded {...props} close={() => setOpen(false)} />
      ) : (
        <Collapsed video={video} onSeek={onSeek} />
      )}
    </div>
  );
}

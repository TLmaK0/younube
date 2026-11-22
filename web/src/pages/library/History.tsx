import { useT } from '../../app/context';
import { useLibrary } from '../../app/library';
import { Icon } from '../../components/Icon';
import { VideoRow } from '../../components/SearchRows';

function ClearButton() {
  const t = useT();
  const { act } = useLibrary();
  return (
    <button className="pill" data-testid="clear-history" onClick={act.clearHistory}>
      <Icon name="remove" /> {t('library.clearHistory')}
    </button>
  );
}

export function History() {
  const t = useT();
  const history = useLibrary().library?.history ?? [];
  return (
    <div className="results">
      <div className="feed-head">
        <h1 className="feed-title">{t('library.history')}</h1>
        {history.length > 0 && <ClearButton />}
      </div>
      {history.length === 0 && <p className="empty">{t('library.emptyHistory')}</p>}
      {history.map((v) => (
        <VideoRow key={v.id} video={v} />
      ))}
    </div>
  );
}

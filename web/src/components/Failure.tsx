import { useT } from '../app/context';
import type { FailureReason } from '../lib/api';

// A failure always renders its reason; it never looks like "nothing happened".
export function Failure({ reason, retry }: { reason: FailureReason; retry?: () => void }) {
  const t = useT();
  return (
    <div className="failure" role="alert" data-reason={reason}>
      <h2>{t('failure.title')}</h2>
      <p>{t(`failure.${reason}`)}</p>
      {retry && (
        <button className="pill" onClick={retry}>
          {t('failure.retry')}
        </button>
      )}
    </div>
  );
}

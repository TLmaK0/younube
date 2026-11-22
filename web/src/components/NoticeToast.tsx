import { useEffect } from 'react';
import { useT } from '../app/context';
import { notices, useLocal } from '../app/local';

// The confirmation YouTube shows after a card action, with "Deshacer" where it can be undone.
function useNotice() {
  const notice = useLocal(notices);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notices.set(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);
  return notice;
}

export function NoticeToast() {
  const t = useT();
  const notice = useNotice();
  if (!notice) return null;
  const undo = notice.undo && (() => (notice.undo?.(), notices.set(null)));
  return (
    <div className="toast notice" role="status" data-testid="notice">
      <span>{t(notice.text)}</span>
      {undo && (
        <button className="link" onClick={undo}>
          {t('toast.undo')}
        </button>
      )}
    </div>
  );
}

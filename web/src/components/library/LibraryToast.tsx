import { useT } from '../../app/context';
import { useLibrary } from '../../app/library';

// A failed library write is shown, with its reason, until dismissed.
export function LibraryToast() {
  const t = useT();
  const { failure, dismiss } = useLibrary();
  if (!failure) return null;
  return (
    <div className="toast" role="alert" data-reason={failure}>
      <span>{t(`failure.${failure}`)}</span>
      <button className="link" onClick={dismiss}>
        {t('library.dismiss')}
      </button>
    </div>
  );
}

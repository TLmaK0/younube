import { useRef } from 'react';
import type { VideoCard } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { notify } from '../../app/local';
import { Dialog } from '../Dialog';

// The async clipboard only exists on https or localhost; on a plain-http LAN address the link is
// selected and copied the old way, and stays selected for a manual copy if even that is refused.
async function copy(input: HTMLInputElement | null, text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    input?.select();
    if (!document.execCommand('copy')) throw new Error('copy refused');
  }
}

function useCopy(link: string, close: () => void) {
  const input = useRef<HTMLInputElement>(null);
  const onCopy = () =>
    copy(input.current, link).then(
      () => (close(), notify('share.copied')),
      () => input.current?.select(),
    );
  return { input, onCopy };
}

export function ShareDialog({ video, close }: { video: VideoCard; close: () => void }) {
  const t = useT();
  const link = `https://www.youtube.com/watch?v=${video.id}`;
  const { input, onCopy } = useCopy(link, close);
  return (
    <Dialog title={t('watch.share')} close={close} testId="share-dialog">
      <div className="share-row">
        <input ref={input} readOnly value={link} aria-label={t('watch.share')} />
        <button className="pill primary" onClick={onCopy}>
          {t('share.copy')}
        </button>
      </div>
    </Dialog>
  );
}

import { useEffect, useRef, type RefObject, type SyntheticEvent } from 'react';
import { createPortal } from 'react-dom';
import type { VideoCard } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { useCardActions } from '../../app/useCardActions';
import { useDismiss } from '../../app/useDismiss';
import type { TextKey } from '../../lib/i18n';
import { Icon } from '../Icon';
import type { IconName } from '../icons';

export type CardDialog = 'save' | 'share';
export const MENU_SIZE = { width: 280, height: 240 };
const stop = (e: SyntheticEvent) => e.stopPropagation();

interface Props {
  video: VideoCard;
  pos: { top: number; left: number };
  close: () => void;
  owner: RefObject<HTMLElement>;
  open: (d: CardDialog) => void;
}

function useEntries({ video, open }: Props): [IconName, TextKey, () => void][] {
  const a = useCardActions(video);
  return [
    ['playlist', 'card.queue', a.queue],
    ['watchLaterOutline', 'card.watchLater', a.watchLater],
    ['bookmark', 'card.save', () => open('save')],
    ['share', 'watch.share', () => open('share')],
    ['notInterested', 'card.notInterested', a.hide],
  ];
}

// Scrolling detaches the menu from its card, so it closes, as YouTube's does.
function useCloseOnScroll(close: () => void) {
  useEffect(() => {
    window.addEventListener('scroll', close, { passive: true });
    return () => window.removeEventListener('scroll', close);
  }, [close]);
}

function Entry({ icon, label, run }: { icon: IconName; label: TextKey; run: () => void }) {
  const t = useT();
  return (
    <li role="menuitem" className={label === 'card.notInterested' ? 'separated' : undefined} onClick={run}>
      <Icon name={icon} />
      <span>{t(label)}</span>
    </li>
  );
}

export function CardMenuPopup(props: Props) {
  const menu = useRef<HTMLUListElement>(null);
  const entries = useEntries(props);
  useDismiss(props.close, menu, props.owner);
  useCloseOnScroll(props.close);
  return createPortal(
    <ul ref={menu} className="popup-menu card-menu" role="menu" style={props.pos} onClick={stop}>
      {entries.map(([icon, label, run]) => (
        <Entry key={label} icon={icon} label={label} run={() => (props.close(), run())} />
      ))}
    </ul>,
    document.body,
  );
}

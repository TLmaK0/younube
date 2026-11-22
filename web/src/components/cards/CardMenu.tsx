import { useRef, useState, type MouseEvent } from 'react';
import type { VideoCard } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { placeMenu } from '../../lib/placeMenu';
import { Icon } from '../Icon';
import { CardMenuPopup, MENU_SIZE, type CardDialog } from './CardMenuPopup';
import { SaveDialog } from './SaveDialog';
import { ShareDialog } from './ShareDialog';

type Position = { top: number; left: number };

function useMenu() {
  const button = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<Position>();
  const [dialog, setDialog] = useState<CardDialog>();
  const toggle = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = button.current?.getBoundingClientRect();
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    setPos(pos || !rect ? undefined : placeMenu(rect, viewport, MENU_SIZE));
  };
  return { button, pos, close: () => setPos(undefined), toggle, dialog, setDialog };
}

type Menu = ReturnType<typeof useMenu>;

function Trigger({ m }: { m: Menu }) {
  const t = useT();
  return (
    <button
      ref={m.button}
      className="icon-btn card-menu-btn"
      aria-label={t('card.actions')}
      aria-expanded={!!m.pos}
      data-testid="card-menu-button"
      onClick={m.toggle}
    >
      <Icon name="more" />
    </button>
  );
}

// The ⋮ on every video card. It lives inside the card's link, so its clicks never navigate.
export function CardMenu({ video }: { video: VideoCard }) {
  const m = useMenu();
  const shut = () => m.setDialog(undefined);
  return (
    <>
      <Trigger m={m} />
      {m.pos && (
        <CardMenuPopup video={video} pos={m.pos} close={m.close} owner={m.button} open={m.setDialog} />
      )}
      {m.dialog === 'save' && <SaveDialog video={video} close={shut} />}
      {m.dialog === 'share' && <ShareDialog video={video} close={shut} />}
    </>
  );
}

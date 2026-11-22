import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp, useT } from '../../app/context';
import { useDismiss } from '../../app/useDismiss';
import { Icon } from '../Icon';
import { MenuItem } from './MenuItem';
import { SettingsPage, type Page } from './SettingsPages';
import { ShortcutsDialog } from './ShortcutsDialog';

type Act = (what: 'keys' | 'history') => void;

function useValues() {
  const t = useT();
  const { appearance, lang, restricted } = useApp();
  return {
    appearance: t('menu.appearance', { value: t(`appearance.${appearance}.value`) }),
    language: t('menu.language', { value: t(`lang.${lang}`) }),
    restricted: t('menu.restricted', { value: t(restricted ? 'restricted.on' : 'restricted.off') }),
  };
}

function MainPage({ go, act }: { go: (p: Page) => void; act: Act }) {
  const t = useT();
  const v = useValues();
  return (
    <>
      <MenuItem icon="dark" more label={v.appearance} onClick={() => go('appearance')} />
      <MenuItem icon="language" more label={v.language} onClick={() => go('language')} />
      <MenuItem icon="restricted" more label={v.restricted} onClick={() => go('restricted')} />
      <hr className="menu-divider" />
      <MenuItem icon="keyboard" label={t('menu.shortcuts')} onClick={() => act('keys')} />
      <MenuItem icon="history" label={t('menu.history')} onClick={() => act('history')} />
    </>
  );
}

function useSettings() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState<Page>();
  const [keys, setKeys] = useState(false);
  const close = () => (setOpen(false), setPage(undefined));
  const act: Act = (what) => (close(), what === 'keys' ? setKeys(true) : navigate('/feed/history'));
  const toggle = () => (open ? close() : setOpen(true));
  return { open, toggle, page, setPage, keys, setKeys, close, act };
}

type Settings = ReturnType<typeof useSettings>;

function Panel({ s }: { s: Settings }) {
  return (
    <div className="masthead-menu" role="menu" data-testid="settings-menu">
      {s.page ? (
        <SettingsPage page={s.page} back={() => s.setPage(undefined)} />
      ) : (
        <MainPage go={s.setPage} act={s.act} />
      )}
    </div>
  );
}

function Trigger({ toggle }: { toggle: () => void }) {
  const t = useT();
  return (
    <button
      className="icon-btn"
      data-testid="settings-button"
      aria-label={t('menu.settings')}
      onClick={toggle}
    >
      <Icon name="more" />
    </button>
  );
}

// YouTube's masthead ⋮ for a signed-out user: appearance, language, Restricted Mode, shortcuts.
export function SettingsMenu() {
  const s = useSettings();
  const anchor = useRef<HTMLDivElement>(null);
  useDismiss(() => s.open && s.close(), anchor);
  return (
    <div className="popup-anchor" ref={anchor}>
      <Trigger toggle={s.toggle} />
      {s.open && <Panel s={s} />}
      {s.keys && <ShortcutsDialog close={() => s.setKeys(false)} />}
    </div>
  );
}

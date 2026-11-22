import { useApp, useT } from '../../app/context';
import type { Lang } from '../../lib/i18n';
import type { Appearance } from '../../lib/prefs';
import { MenuChoice, SubPage } from './MenuItem';

export type Page = 'appearance' | 'language' | 'restricted';
const appearances: Appearance[] = ['device', 'dark', 'light'];
const langs: Lang[] = ['es', 'en'];

function AppearancePage() {
  const t = useT();
  const { appearance, setAppearance } = useApp();
  return (
    <>
      <p className="menu-hint">{t('appearance.hint')}</p>
      {appearances.map((a) => (
        <MenuChoice
          key={a}
          label={t(`appearance.${a}`)}
          on={a === appearance}
          onPick={() => setAppearance(a)}
        />
      ))}
    </>
  );
}

function LanguagePage() {
  const t = useT();
  const { lang, setLang } = useApp();
  return (
    <>
      <p className="menu-hint">{t('language.hint')}</p>
      {langs.map((l) => (
        <MenuChoice key={l} label={t(`lang.${l}`)} on={l === lang} onPick={() => setLang(l)} />
      ))}
    </>
  );
}

function RestrictedPage() {
  const t = useT();
  const { restricted, setRestricted } = useApp();
  return (
    <div className="menu-restricted">
      <p className="menu-hint">{t('restricted.hint')}</p>
      <p className="menu-hint">{t('restricted.scope')}</p>
      <label className="switch-row">
        <span>{t('restricted.toggle')}</span>
        <input
          type="checkbox"
          role="switch"
          checked={restricted}
          onChange={(e) => setRestricted(e.target.checked)}
        />
      </label>
    </div>
  );
}

const titles = {
  appearance: 'appearance.title',
  language: 'language.title',
  restricted: 'restricted.title',
} as const;
const bodies = { appearance: AppearancePage, language: LanguagePage, restricted: RestrictedPage };

export function SettingsPage({ page, back }: { page: Page; back: () => void }) {
  const t = useT();
  const Body = bodies[page];
  return (
    <SubPage title={t(titles[page])} back={back} backLabel={t('menu.back')}>
      <Body />
    </SubPage>
  );
}

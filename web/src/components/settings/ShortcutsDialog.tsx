import { useT } from '../../app/context';
import { shortcutGroups } from '../../lib/shortcuts';
import { Dialog } from '../Dialog';

type Group = (typeof shortcutGroups)[number];

function Row({ item }: { item: Group['items'][number] }) {
  const t = useT();
  return (
    <div className="shortcut">
      <dt>{t(item.label)}</dt>
      <dd>
        {item.keys.map((k) => (
          <kbd key={k}>{k}</kbd>
        ))}
      </dd>
    </div>
  );
}

function GroupView({ group }: { group: Group }) {
  const t = useT();
  return (
    <section className="shortcuts">
      <h3>{t(group.title)}</h3>
      <dl>
        {group.items.map((s) => (
          <Row key={s.label} item={s} />
        ))}
      </dl>
    </section>
  );
}

// "Combinaciones de teclas": every shortcut the app answers to, grouped as YouTube groups them.
export function ShortcutsDialog({ close }: { close: () => void }) {
  const t = useT();
  return (
    <Dialog title={t('keys.title')} close={close} testId="shortcuts-dialog">
      {shortcutGroups.map((group) => (
        <GroupView key={group.title} group={group} />
      ))}
    </Dialog>
  );
}

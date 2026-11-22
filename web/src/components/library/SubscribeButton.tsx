import type { ChannelRef } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { useLibrary } from '../../app/library';
import { has } from '../../lib/library';

function useSubscription(channel: ChannelRef) {
  const { library, act } = useLibrary();
  const subscribed = has(library?.subscriptions, channel.id);
  const { id, name, avatar, verified } = channel;
  const toggle = () => (subscribed ? act.unsubscribe(id) : act.subscribe({ id, name, avatar, verified }));
  return { subscribed, toggle };
}

export function SubscribeButton({ channel }: { channel: ChannelRef }) {
  const t = useT();
  const { subscribed, toggle } = useSubscription(channel);
  return (
    <button
      className={`pill subscribe${subscribed ? '' : ' primary'}`}
      data-testid="subscribe"
      aria-pressed={subscribed}
      onClick={toggle}
    >
      {t(subscribed ? 'library.subscribed' : 'library.subscribe')}
    </button>
  );
}

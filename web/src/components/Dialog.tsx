import type { ReactNode, SyntheticEvent } from 'react';
import { createPortal } from 'react-dom';
import { useT } from '../app/context';
import { useEscape } from '../app/useDismiss';
import { Icon } from './Icon';

const stop = (e: SyntheticEvent) => e.stopPropagation();

interface Props {
  title: string;
  close: () => void;
  testId: string;
  children: ReactNode;
}

function Head({ title, close }: Pick<Props, 'title' | 'close'>) {
  const t = useT();
  return (
    <header className="dialog-head">
      <h2>{title}</h2>
      <button className="icon-btn" aria-label={t('library.dismiss')} onClick={close}>
        <Icon name="close" />
      </button>
    </header>
  );
}

function Box({ title, close, testId, children }: Props) {
  return (
    <div
      className="dialog"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-testid={testId}
      onMouseDown={stop}
    >
      <Head title={title} close={close} />
      {children}
    </div>
  );
}

// A modal over a scrim, rendered at the body so it never sits inside a card's link. A press on
// the scrim, the close button or Escape closes it; clicks inside never reach the card below.
export function Dialog(props: Props) {
  useEscape(props.close);
  return createPortal(
    <div className="dialog-scrim" onMouseDown={props.close} onClick={stop}>
      <Box {...props} />
    </div>,
    document.body,
  );
}

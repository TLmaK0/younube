import { useMemo, useState } from 'react';
import { useApp, useT } from '../app/context';
import { useRecognition } from '../app/useRecognition';
import { useSearchGo } from '../app/useSearchBox';
import { speechRecognition, type RecognitionCtor } from '../lib/speech';
import { Dialog } from './Dialog';
import { Icon } from './Icon';

function Listening({ status, retry }: ReturnType<typeof useRecognition>) {
  const t = useT();
  const listening = status === 'voice.listening';
  return (
    <>
      <p className="voice-status" data-reason={listening ? undefined : status}>
        {t(status)}
      </p>
      <button
        className={`voice-mic${listening ? ' live' : ''}`}
        aria-label={t('voice.search')}
        onClick={retry}
      >
        <Icon name="mic" />
      </button>
    </>
  );
}

function VoiceDialog({ ctor, close }: { ctor: RecognitionCtor; close: () => void }) {
  const t = useT();
  const { lang } = useApp();
  const go = useSearchGo();
  const recognition = useRecognition(ctor, lang, (text) => (close(), go(text)));
  return (
    <Dialog title={t('voice.search')} close={close} testId="voice-dialog">
      <Listening {...recognition} />
    </Dialog>
  );
}

// The microphone next to the search box. Browsers without the Web Speech API never see it.
export function VoiceSearch() {
  const t = useT();
  const ctor = useMemo(() => speechRecognition(window), []);
  const [open, setOpen] = useState(false);
  if (!ctor) return null;
  return (
    <>
      <button
        className="icon-btn voice-btn"
        data-testid="voice-button"
        aria-label={t('voice.search')}
        onClick={() => setOpen(true)}
      >
        <Icon name="mic" />
      </button>
      {open && <VoiceDialog ctor={ctor} close={() => setOpen(false)} />}
    </>
  );
}

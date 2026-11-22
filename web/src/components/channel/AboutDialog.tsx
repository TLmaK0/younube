import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { ChannelAbout, ChannelLink } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { aboutRows } from '../../lib/channel';
import { Icon } from '../Icon';
import { Glyph } from './Glyph';

function useEscape(onClose: () => void) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="about-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function Links({ links }: { links: ChannelLink[] }) {
  return (
    <ul className="about-links" data-testid="about-links">
      {links.map((l) => (
        <li key={l.url}>
          <span className="about-link-title">{l.title}</span>
          <a href={l.url} target="_blank" rel="noreferrer noopener" className="link">
            {l.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

function Details({ about }: { about: ChannelAbout }) {
  return (
    <ul className="about-details">
      {aboutRows(about).map(([glyph, text]) => (
        <li key={glyph} data-testid={`about-${glyph}`}>
          <Glyph name={glyph} />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

function Sections({ about }: { about: ChannelAbout }) {
  const t = useT();
  return (
    <>
      {about.description && (
        <Section title={t('channel.aboutDescription')}>
          <p className="about-description">{about.description}</p>
        </Section>
      )}
      {about.links.length > 0 && (
        <Section title={t('channel.aboutLinks')}>
          <Links links={about.links} />
        </Section>
      )}
    </>
  );
}

function Head({ name, onClose }: { name: string; onClose: () => void }) {
  const t = useT();
  return (
    <header className="about-head">
      <h2>{name}</h2>
      <button className="icon-btn" aria-label={t('channel.close')} onClick={onClose}>
        <Icon name="close" />
      </button>
    </header>
  );
}

function Scroll({ about }: { about: ChannelAbout }) {
  const t = useT();
  return (
    <div className="about-scroll">
      <Sections about={about} />
      <Section title={t('channel.aboutDetails')}>
        <Details about={about} />
      </Section>
    </div>
  );
}

interface DialogProps {
  name: string;
  about: ChannelAbout;
  onClose: () => void;
}

const dialogProps = (name: string) => ({
  role: 'dialog',
  'aria-modal': true,
  'aria-label': name,
  className: 'about-dialog',
  'data-testid': 'about-dialog',
});

// YouTube's About dialog, opened from "...más" or from the links line.
export function AboutDialog({ name, about, onClose }: DialogProps) {
  useEscape(onClose);
  // A portal: the page column is a size container, which would trap a fixed overlay inside it.
  return createPortal(
    <div className="about-backdrop" onClick={onClose}>
      <div {...dialogProps(name)} onClick={(e) => e.stopPropagation()}>
        <Head name={name} onClose={onClose} />
        <Scroll about={about} />
      </div>
    </div>,
    document.body,
  );
}

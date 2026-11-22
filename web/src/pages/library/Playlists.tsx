import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { LocalPlaylist } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { useLibrary } from '../../app/library';

function useNewPlaylist() {
  const { act } = useLibrary();
  const [name, setName] = useState('');
  const submit = (e: FormEvent) => (
    e.preventDefault(), name.trim() && (act.createPlaylist(name.trim()), setName(''))
  );
  return { name, setName, submit };
}

export function NewPlaylist() {
  const t = useT();
  const { name, setName, submit } = useNewPlaylist();
  const label = t('library.playlistName');
  return (
    <form className="new-playlist" onSubmit={submit}>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={label} aria-label={label} />
      <button className="pill" type="submit">
        {t('library.create')}
      </button>
    </form>
  );
}

function Tile({ p }: { p: LocalPlaylist }) {
  const t = useT();
  return (
    <Link to={`/playlist?list=${p.id}`} className="grid-card" data-testid="local-playlist">
      <div className="thumb stacked">
        {p.videos[0] && <img src={p.videos[0].thumbnail} alt="" referrerPolicy="no-referrer" />}
      </div>
      <div className="grid-text">
        <h3>{p.title}</h3>
        <p className="meta">{t('library.videos', { n: p.videos.length })}</p>
      </div>
    </Link>
  );
}

export function Playlists() {
  const t = useT();
  const playlists = useLibrary().library?.playlists ?? [];
  return (
    <div className="feed">
      <h1 className="feed-title">{t('nav.playlists')}</h1>
      <NewPlaylist />
      <div className="grid">
        {playlists.map((p) => (
          <Tile key={p.id} p={p} />
        ))}
      </div>
    </div>
  );
}

import type { ChannelAbout, ChannelLink } from '../types.js';
import { at, isNode, list, str, text } from './nodes.js';

// YouTube wraps outbound links in /redirect?q=<destination>; the app links straight to the destination.
export function unwrapRedirect(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const parsed = new URL(url, 'https://www.youtube.com');
  return parsed.pathname === '/redirect' ? (parsed.searchParams.get('q') ?? undefined) : parsed.href;
}

function toLink(node: unknown): ChannelLink | undefined {
  const url = unwrapRedirect(str(at(node, 'link', 'endpoint', 'payload', 'url')));
  const title = text(at(node, 'title'));
  if (!url || !title) return undefined;
  return { title, url, label: text(at(node, 'link')) ?? url };
}

// getAbout() of a channel with the dialog (AboutChannel > AboutChannelView, measured on @NASA).
export function toAbout(about: unknown): ChannelAbout | undefined {
  const m = at(about, 'metadata');
  if (!isNode(m)) return undefined;
  return {
    description: str(m.description),
    links: list(m.links)
      .map(toLink)
      .filter((l): l is ChannelLink => !!l),
    joined: text(m.joined_date),
    views: text(m.view_count),
    videos: text(m.video_count),
    subscribers: text(m.subscriber_count),
    country: text(m.country),
    url: str(m.canonical_channel_url),
  };
}

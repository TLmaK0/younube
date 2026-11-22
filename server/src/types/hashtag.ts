import type { Card, Page } from '../types.js';

// A /hashtag/:tag page: YouTube's header ("#music", "203 M vídeos • 31 M canales") and its grid.
export interface HashtagPage extends Page<Card> {
  tag: string;
  title: string;
  subtitle?: string;
}

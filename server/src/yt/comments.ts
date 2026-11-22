import type { Comment } from '../types.js';
import { at, bestImage, first, str, text, type Node } from './nodes.js';

// YouTube's own count text ("663", "1,2 K"); "0" or nothing means no replies.
function replies(view: unknown): string | undefined {
  const count = str(at(view, 'reply_count'));
  return count && /[1-9]/.test(count) ? count : undefined;
}

export function toComment(thread: Node): Comment | undefined {
  const view = at(thread, 'comment');
  const id = str(at(view, 'comment_id'));
  if (!id) return undefined;
  return {
    id,
    author: first(str(at(view, 'author', 'name')), str(at(view, 'author_button_a11y')), '') as string,
    authorId: str(at(view, 'author', 'id')),
    avatar: bestImage(at(view, 'author', 'thumbnails')),
    text: first(text(at(view, 'content')), '') as string,
    published: str(at(view, 'published_time')),
    likes: str(at(view, 'like_count')),
    replies: replies(view),
    pinned: at(view, 'is_pinned') === true,
    hearted: at(view, 'is_hearted') === true,
    byOwner: at(view, 'author_is_channel_owner') === true,
  };
}

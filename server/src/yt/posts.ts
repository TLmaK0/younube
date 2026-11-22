import type { Post } from '../types.js';
import { fromVideo } from './classic.js';
import { at, bestImage, first, isNode, list, str, text, type Node } from './nodes.js';

// A post's attachment: one image, several (PostMultiImage) or a video. Polls and links carry no media.
function images(attachment: unknown): string[] {
  const nodes = at(attachment, 'type') === 'PostMultiImage' ? list(at(attachment, 'images')) : [attachment];
  return nodes
    .filter((n) => at(n, 'type') === 'BackstageImage')
    .map((n) => bestImage(at(n, 'image')))
    .filter((url): url is string => !!url);
}

function video(attachment: unknown) {
  return isNode(attachment) && attachment.type === 'Video' ? fromVideo(attachment) : undefined;
}

function toPost(post: Node): Post | undefined {
  const id = str(post.id);
  if (!id) return undefined;
  return {
    id,
    author: first(str(at(post, 'author', 'name')), '') as string,
    avatar: bestImage(at(post, 'author', 'thumbnails')),
    text: first(text(post.content), '') as string,
    published: text(post.published),
    likes: text(post.vote_count),
    comments: text(at(post, 'action_buttons', 'reply_button', 'text')),
    images: images(post.attachment),
    video: video(post.attachment),
  };
}

// The Publicaciones tab: BackstagePostThread > BackstagePost (also SharedPost / Post by shape).
export function toPosts(nodes: unknown[]): Post[] {
  return nodes
    .map((n) => (at(n, 'type') === 'BackstagePostThread' ? at(n, 'post') : n))
    .filter(isNode)
    .filter((n) => /Post$/.test(String(n.type)))
    .map(toPost)
    .filter((p): p is Post => !!p);
}

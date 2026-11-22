import { useCallback } from 'react';
import type { Post } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { usePaged } from '../../app/usePaged';
import { channelPosts, channelPostsMore } from '../../lib/channelApi';
import { Avatar } from '../Avatar';
import { Icon } from '../Icon';
import { PagedList } from '../PagedList';
import { RichText } from '../RichText';
import { VideoRow } from '../SearchRows';

function Actions({ post }: { post: Post }) {
  const t = useT();
  return (
    <div className="post-actions">
      <span className="post-count" aria-label={t('channel.likes')}>
        <Icon name="like" size={20} />
        {post.likes}
      </span>
      <Icon name="dislike" size={20} />
      <span className="post-count" aria-label={t('channel.comment')}>
        <Icon name="comment" size={20} />
        {post.comments}
      </span>
    </div>
  );
}

function Media({ post }: { post: Post }) {
  return (
    <>
      {post.images.map((src) => (
        <img key={src} className="post-image" src={src} alt="" loading="lazy" referrerPolicy="no-referrer" />
      ))}
      {post.video && <VideoRow video={post.video} />}
    </>
  );
}

function PostCard({ post }: { post: Post }) {
  return (
    <article className="post" data-testid="channel-post">
      <Avatar src={post.avatar} name={post.author} size={40} />
      <div className="post-body">
        <p className="post-head">
          <span className="post-author">{post.author}</span> <span className="meta">{post.published}</span>
        </p>
        <p className="post-text">
          <RichText text={post.text} />
        </p>
        <Media post={post} />
        <Actions post={post} />
      </div>
    </article>
  );
}

// The Publicaciones tab: the channel's text, image and video posts, paged.
export function Posts({ refId }: { refId: string }) {
  const t = useT();
  const first = useCallback(() => channelPosts(refId), [refId]);
  const paged = usePaged<Post>(first, channelPostsMore, `${refId}|posts`);
  return (
    <div className="channel-posts">
      <PagedList paged={paged} empty={t('channel.empty')}>
        {paged.items.map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
      </PagedList>
    </div>
  );
}

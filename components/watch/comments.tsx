"use client";

import { useMutation } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";
import { ConnectLink } from "@/components/auth/connect-link";
import { LikeIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { inputClass, Select } from "@/components/ui/field";
import { ChannelAvatar } from "@/components/video/channel-avatar";
import { LoadMore } from "@/components/video/load-more";
import { RowsSkeleton } from "@/components/video/video-grid";
import { Link } from "@/i18n/navigation";
import { useInfinitePage } from "@/hooks/use-infinite-page";
import { useSession } from "@/hooks/use-session";
import { apiSend, errorCode } from "@/lib/api-client";
import type { CommentItem } from "@/lib/api-types";
import { youtubeAccountEnabled } from "@/lib/features";

type OnPosted = (comment: CommentItem) => void;

/** Posts a comment on a video, or a reply when given the thread's ID. */
function CommentForm({
  target,
  initialText = "",
  onPosted,
  onCancel,
}: {
  target: { videoId: string } | { parentId: string };
  initialText?: string;
  onPosted: OnPosted;
  onCancel?: () => void;
}) {
  const t = useTranslations("watch");
  const common = useTranslations("common");
  const errors = useTranslations("state.errors");
  const { ready, canManage } = useSession();
  const [text, setText] = useState(initialText);
  const isReply = "parentId" in target;
  const label = t(isReply ? "reply" : "commentPlaceholder");
  const post = useMutation({
    mutationFn: () =>
      apiSend<CommentItem>("POST", isReply ? "/api/me/replies" : "/api/me/comments", {
        ...target,
        text,
      }),
    onSuccess: (comment) => {
      setText("");
      onPosted(comment);
      toast.success(t("commentPosted"));
    },
    onError: (error) => toast.error(errors(`${errorCode(error)}.title`)),
  });

  if (!ready) return null;
  if (!canManage) {
    return (
      <ConnectLink access="manage" className="text-sm text-primary-text underline underline-offset-4">
        {t("commentConnect")}
      </ConnectLink>
    );
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim()) post.mutate();
      }}
      className="space-y-2"
    >
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={10_000}
        rows={2}
        // The form opens from the Reply button, so typing should start right away.
        autoFocus={isReply}
        aria-label={label}
        placeholder={label}
        className={inputClass}
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={!text.trim() || post.isPending}>
          {t("post")}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            {common("cancel")}
          </Button>
        )}
      </div>
    </form>
  );
}

function Replies({
  parentId,
  posted,
  onPosted,
  now,
}: {
  parentId: string;
  posted: CommentItem[];
  onPosted: OnPosted;
  now: number;
}) {
  const t = useTranslations("common");
  const feed = useInfinitePage<CommentItem>("/api/youtube/replies", { parentId });
  if (feed.isPending) return <p className="mt-3 text-sm text-muted-foreground">{t("loading")}</p>;
  const replies = [
    ...feed.items.filter(({ id }) => !posted.some((item) => item.id === id)),
    ...posted,
  ];
  return (
    <>
      <ul className="mt-4 space-y-5">
        {replies.map((reply) => (
          <Comment key={reply.id} comment={reply} threadId={parentId} onReplied={onPosted} now={now} />
        ))}
      </ul>
      {feed.hasNextPage && (
        <Button variant="ghost" size="sm" disabled={feed.isFetchingNextPage} onClick={() => void feed.fetchNextPage()}>
          {t("loadMore")}
        </Button>
      )}
    </>
  );
}

function Comment({
  comment,
  threadId,
  onReplied,
  now,
  children,
}: {
  comment: CommentItem;
  threadId: string;
  onReplied: OnPosted;
  now: number;
  /** Extra actions next to the Reply button. */
  children?: ReactNode;
}) {
  const t = useTranslations("watch");
  const format = useFormatter();
  const [replying, setReplying] = useState(false);
  // Newer than `now` if it was posted after the list loaded.
  const publishedAt = new Date(comment.publishedAt).getTime();

  return (
    <li className="flex gap-3">
      <ChannelAvatar src={comment.avatar} />
      <div className="min-w-0 flex-1">
        <p className="text-sm">
          {comment.authorChannelId ? (
            <Link href={`/channel/${comment.authorChannelId}`} className="font-semibold hover:text-primary-text">
              {comment.author}
            </Link>
          ) : (
            <span className="font-semibold">{comment.author}</span>
          )}{" "}
          <time dateTime={comment.publishedAt} className="text-muted-foreground">
            {format.relativeTime(publishedAt, Math.max(now, publishedAt))}
          </time>
        </p>
        <p className="mt-0.5 text-[0.9375rem] leading-relaxed break-words whitespace-pre-line">{comment.text}</p>
        <div className="mt-1 flex items-center gap-4 text-sm text-muted-foreground">
          {comment.likeCount > 0 && (
            <span className="flex items-center gap-1 font-numeric">
              <LikeIcon className="size-4" />
              {format.number(comment.likeCount, { notation: "compact" })}
            </span>
          )}
          <button
            type="button"
            aria-expanded={replying}
            disabled={!youtubeAccountEnabled}
            onClick={() => setReplying(!replying)}
            className="font-semibold hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
          >
            {t("reply")}
          </button>
        </div>
        {replying && (
          <div className="mt-3">
            <CommentForm
              target={{ parentId: threadId }}
              // Replies to a reply join the same thread, so say whom they answer.
              initialText={comment.id === threadId ? "" : `${comment.author} `}
              onPosted={(reply) => {
                setReplying(false);
                onReplied(reply);
              }}
              onCancel={() => setReplying(false)}
            />
          </div>
        )}
        {children}
      </div>
    </li>
  );
}

function Thread({ comment, now }: { comment: CommentItem; now: number }) {
  const t = useTranslations("watch");
  const [open, setOpen] = useState(false);
  const [posted, setPosted] = useState<CommentItem[]>([]);
  const count = comment.replyCount + posted.length;
  const addReply = (reply: CommentItem) => {
    setPosted((replies) => [...replies, reply]);
    setOpen(true);
  };

  return (
    <Comment comment={comment} threadId={comment.id} onReplied={addReply} now={now}>
      {count > 0 && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="mt-2 block text-sm font-semibold text-primary-text"
        >
          {open ? t("hideReplies") : t("replies", { count })}
        </button>
      )}
      {open && <Replies parentId={comment.id} posted={posted} onPosted={addReply} now={now} />}
    </Comment>
  );
}

export function Comments({ videoId, count }: { videoId: string; count?: number }) {
  const t = useTranslations("watch");
  const errors = useTranslations("state.errors");
  const format = useFormatter();
  const [order, setOrder] = useState<"relevance" | "time">("relevance");
  const [posted, setPosted] = useState<CommentItem[]>([]);
  const feed = useInfinitePage<CommentItem>("/api/youtube/comments", { videoId, order });
  const comments = [...posted, ...feed.items.filter(({ id }) => !posted.some((item) => item.id === id))];

  return (
    <section className="mt-8">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">
          {t("comments")}{" "}
          {count !== undefined && (
            <span className="font-numeric font-normal text-muted-foreground">{format.number(count)}</span>
          )}
        </h2>
        {!feed.error && (
          <Select
            aria-label={t("comments")}
            value={order}
            onChange={(event) => setOrder(event.target.value as typeof order)}
            className="w-36"
          >
            <option value="relevance">{t("sortTop")}</option>
            <option value="time">{t("sortNew")}</option>
          </Select>
        )}
      </div>
      {feed.isPending ? (
        <RowsSkeleton count={3} />
      ) : feed.error && comments.length === 0 ? (
        <p className="text-muted-foreground">{errors(`${errorCode(feed.error)}.body`)}</p>
      ) : (
        <>
          <CommentForm target={{ videoId }} onPosted={(comment) => setPosted([comment, ...posted])} />
          {comments.length === 0 && <p className="mt-4 text-muted-foreground">{t("noComments")}</p>}
          <ul className="mt-6 space-y-6">
            {comments.map((comment) => (
              <Thread key={comment.id} comment={comment} now={feed.dataUpdatedAt} />
            ))}
          </ul>
          {feed.hasNextPage && (
            <LoadMore pending={feed.isFetchingNextPage} onLoad={() => void feed.fetchNextPage()} />
          )}
        </>
      )}
    </section>
  );
}

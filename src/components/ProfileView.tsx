"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Avatar from "@/components/Avatar";
import { RankBadge, RankProgress } from "@/components/RankBadge";
import { isAvatarId, type AvatarId } from "@/lib/avatars";
import { BRAND_PATHS } from "@/lib/brand-icons";
import { LINK_KEYS, LINK_LABELS, readLinks, type Links } from "@/lib/links";
import { achievementById } from "@/lib/achievements";
import { collection, doc, getDoc, getDocs, limit, query, where } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { useNow } from "@/lib/use-now";
import { useAuth } from "@/lib/auth-context";
import { useDocumentTitle } from "@/lib/use-document-title";
import { describeAge, kindLabel, toRequestItem, type RequestItem } from "@/lib/requests";
import { rankLabel, toEntryItem, type EntryItem } from "@/lib/entries";
import ShareAnswer from "@/components/ShareAnswer";
import UpArrow from "@/components/UpArrow";
import { normaliseSpark } from "@/lib/sparks";
import PhaseLabel from "@/components/PhaseLabel";
import AnswerCount from "@/components/AnswerCount";

const LIST_LIMIT = 100;

type Profile = { name: string; since: Date | null; avatar: AvatarId | null; bio: string; links: Links; xp: number; achievements: string[] };
type AnswerRow = { entry: EntryItem; request: RequestItem };
type Loaded = { profile: Profile; fires: RequestItem[]; answers: AnswerRow[] };
type State = { status: "loading" } | { status: "missing" } | { status: "error" } | ({ status: "ready" } & Loaded);

/** Someone's public page: their name, their numbers, their fires and their answers. */
export default function ProfileView({ uid }: { uid: string }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [tab, setTab] = useState<"answers" | "fires" | null>(null);
  const now = useNow();
  const { user } = useAuth();
  useDocumentTitle(state.status === "ready" ? state.profile.name : null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const db = getDb();
        const snap = await getDoc(doc(db, "users", uid));
        const data = snap.exists() ? snap.data() : null;
        const name = data && typeof data.displayName === "string" && data.displayName !== "" ? data.displayName : null;
        if (!name) {
          if (!cancelled) setState({ status: "missing" });
          return;
        }
        const created = data?.createdAt as { toDate?: () => Date } | undefined;

        const [requestSnap, entrySnap] = await Promise.all([
          getDocs(
            query(
              collection(db, "requests"),
              where("requesterId", "==", uid),
              where("moderation", "==", "ok"),
              limit(LIST_LIMIT),
            ),
          ),
          getDocs(
            query(
              collection(db, "entries"),
              where("authorId", "==", uid),
              where("moderation", "==", "ok"),
              limit(LIST_LIMIT),
            ),
          ),
        ]);

        const fires = requestSnap.docs
          .map((d) => toRequestItem(d.id, d.data()))
          .filter((r): r is RequestItem => r !== null)
          .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));

        const entries = entrySnap.docs
          .map((d) => toEntryItem(d.id, d.data()))
          .filter((e): e is EntryItem => e !== null);
        const requests = new Map<string, RequestItem | null>();
        await Promise.all(
          [...new Set(entries.map((e) => e.requestId))].map(async (id) => {
            const s = await getDoc(doc(db, "requests", id)).catch(() => null);
            requests.set(id, s && s.exists() ? toRequestItem(s.id, s.data() ?? {}) : null);
          }),
        );
        const answers = entries
          .map((entry): AnswerRow | null => {
            const request = requests.get(entry.requestId) ?? null;
            return request ? { entry, request } : null;
          })
          .filter((a): a is AnswerRow => a !== null)
          .sort((a, b) => (b.request.createdAt?.getTime() ?? 0) - (a.request.createdAt?.getTime() ?? 0));

        if (!cancelled) {
          setState({
            status: "ready",
            profile: {
              name,
              since: typeof created?.toDate === "function" ? created.toDate() : null,
              avatar: isAvatarId(data?.avatar) ? data.avatar : null,
              bio: typeof data?.bio === "string" ? data.bio : "",
              links: readLinks(data?.links),
              xp: typeof data?.xp === "number" && data.xp > 0 ? data.xp : 0,
              achievements: Array.isArray(data?.achievements)
                ? (data.achievements as unknown[]).filter((a): a is string => typeof a === "string")
                : [],
            },
            fires,
            answers,
          });
        }
      } catch (err) {
        console.error("Could not load profile", err);
        if (!cancelled) setState({ status: "error" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [uid]);

  if (state.status === "loading") return <p className="muted page-note" role="status">Loading…</p>;
  if (state.status === "error") {
    return (
      <p className="empty page-note" role="alert">
        Couldn&apos;t load this profile right now. Please try again in a moment.
      </p>
    );
  }
  if (state.status === "missing") {
    return (
      <div className="page-note">
        <h1 className="section-title">Profile not found</h1>
        <p className="muted">
          This person may not exist, or hasn&apos;t chosen a name yet. <Link href="/">Back to Fires</Link>
        </p>
      </div>
    );
  }

  const { profile, fires, answers } = state;
  const upvotes = answers.reduce((sum, a) => sum + a.entry.upvoteCount, 0);
  const stokes = fires.reduce((sum, f) => sum + f.stokeCount, 0);
  const isMe = user?.uid === uid;
  // Opens on whichever list has more in it (answers when they are equal).
  const shownTab = tab ?? (fires.length > answers.length ? "fires" : "answers");
  const since = profile.since
    ? profile.since.toLocaleDateString("en-GB", { month: "long", year: "numeric" })
    : null;

  return (
    <div className="profile-layout">
      <aside className="profile-card" aria-label="About this person">
        <Avatar id={profile.avatar} name={profile.name} size="lg" eager />
        <div>
          <div className="profile-name-row">
            <h1 className="profile-name">{profile.name}</h1>
            {isMe && (
              <Link className="profile-edit" href="/settings">
                Edit profile
              </Link>
            )}
          </div>
          {LINK_KEYS.some((k) => profile.links[k]) && (
            <ul className="profile-links" aria-label="Links">
              {LINK_KEYS.filter((k) => profile.links[k]).map((k) => (
                <li key={k}>
                  {/* Member-written address: no referrer, and search engines are told not to count it. */}
                  <a
                    className="share-icon"
                    href={profile.links[k]}
                    target="_blank"
                    rel="noopener noreferrer nofollow ugc"
                    title={LINK_LABELS[k]}
                    aria-label={`${LINK_LABELS[k]} (opens in a new tab)`}
                  >
                    {k === "website" ? (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M3 12h18" />
                        <path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" />
                      </svg>
                    ) : (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d={BRAND_PATHS[k === "twitter" ? "x" : k]} />
                      </svg>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          )}
          {isMe ? <RankProgress xp={profile.xp} /> : <RankBadge xp={profile.xp} />}
          {isMe && <p className="hint profile-xp-note">Lighting fires and answering earns XP. Upvotes and stokes earn more.</p>}
          {since && <p className="profile-since">Member since {since}</p>}
        </div>
        {profile.bio ? (
          <p className="profile-bio">{profile.bio}</p>
        ) : (
          isMe && (
            <p className="profile-bio">
              <Link href="/settings">Add a bio</Link>
            </p>
          )
        )}
        <dl className="profile-stats">
          <Stat label="Upvotes received" value={upvotes} />
          <Stat label="Stokes received" value={stokes} />
        </dl>
        {profile.achievements.some((id) => achievementById(id)) && (
          <div>
          <p className="achievements-label">Achievements</p>
          <ul className="achievement-list" aria-label="Achievements">
            {profile.achievements.map((id) => {
              const a = achievementById(id);
              return a ? (
                <li key={id} className="achievement" title={a.description} data-hint={a.description} tabIndex={0}>
                  {a.name}
                </li>
              ) : null;
            })}
          </ul>
          </div>
        )}
      </aside>

      <section className="profile-content" aria-label="Fires and answers">
        <div className="tabs" role="group" aria-label="Profile sections">
          <button type="button" className="tab" aria-pressed={shownTab === "answers"} onClick={() => setTab("answers")}>
            Answers {answers.length}
          </button>
          <button type="button" className="tab" aria-pressed={shownTab === "fires"} onClick={() => setTab("fires")}>
            Fires {fires.length}
          </button>
        </div>

        {shownTab === "answers" ? (
          answers.length === 0 ? (
            <p className="empty">
              {isMe ? (
                <>
                  You haven&apos;t answered any fires yet. <Link href="/">Browse fires</Link>
                </>
              ) : (
                `${profile.name} hasn't answered any fires yet.`
              )}
            </p>
          ) : (
            <ul className="answer-feed">
              {answers.map(({ entry, request }) => {
                const r = entry.reveal;
                const votes = entry.upvoteCount;
                return (
                  <li key={entry.id} className="card answer-feed-card">
                    <div className="entry-vote">
                      <span
                        className="vote-static"
                        role="img"
                        aria-label={`${votes} ${votes === 1 ? "upvote" : "upvotes"}`}
                      >
                        <UpArrow />
                        <span>{votes}</span>
                      </span>
                    </div>
                    <div className="answer-feed-body">
                      <div className="answer-feed-top">
                        <span className="badge">{kindLabel(request.kind)}</span>
                        {r?.favourite && <span className="badge badge-favourite">Community favourite</span>}
                        {r?.rank != null && <span className="badge badge-rank">{rankLabel(r.rank, r.tied)}</span>}
                        <ShareAnswer
                          entryId={entry.id}
                          requestId={entry.requestId}
                          name={entry.name}
                          concept={entry.concept}
                          authorName={profile.name}
                        />
                      </div>
                      <h3 className="answer-feed-name">
                        <Link href={`/fires/${entry.requestId}#entry-${entry.id}`}>{entry.name}</Link>
                      </h3>
                      <div className="answer-feed-sparks-row">
                        {request.sparks.map((sp) => (
                          <Link
                            key={sp}
                            className="spark spark-link"
                            href={`/library?s=${encodeURIComponent(normaliseSpark(sp))}`}
                            title={`See fires with the spark ${sp}`}
                          >
                            {sp}
                          </Link>
                        ))}
                      </div>
                      <p className="answer-feed-concept">{entry.concept}</p>
                      <div className="answer-feed-foot">
                        <span className="answer-feed-age">
                          {entry.createdAt ? `Answered ${describeAge(entry.createdAt, now)}` : ""}
                        </span>
                        <Link className="answer-feed-link" href={`/fires/${entry.requestId}#entry-${entry.id}`}>
                          See this fire
                        </Link>
                      </div>
                      <p className="hint">Lit by {request.requesterName}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        ) : fires.length === 0 ? (
          <p className="empty">
            {isMe ? (
              <>
                You haven&apos;t lit a fire yet. <Link href="/fires/new">Light one</Link>
              </>
            ) : (
              `${profile.name} hasn't lit a fire yet.`
            )}
          </p>
        ) : (
          <ul className="request-list">
            {fires.map((r) => (
              <li key={r.id}>
                <Link href={`/fires/${r.id}`} className="request-card">
                  <div className="request-card-top">
                    <div className="sparks">
                      {r.sparks.map((s) => (
                        <span className="spark" key={s}>
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="meta">
                    <span className="badge">{kindLabel(r.kind)}</span>
                    <PhaseLabel request={r} now={now} />
                    {r.stokeCount > 0 && (
                      <span>
                        {r.stokeCount} {r.stokeCount === 1 ? "stoke" : "stokes"}
                      </span>
                    )}
                    <AnswerCount requestId={r.id} own={isMe} />
                    <span className="card-open" aria-hidden="true">
                      →
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="profile-stat">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

"use client";

import { useDocumentTitle } from "@/lib/use-document-title";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import Avatar from "@/components/Avatar";
import ThemeToggle from "@/components/ThemeToggle";
import { AVATARS, PACKS, describeWhen, isAvatarId, nextAvatarChange, type AvatarId, type PackId } from "@/lib/avatars";
import { uploadAvatar } from "@/lib/avatar-upload";
import { AvatarError } from "@/lib/display-name";
import { BIO_MAX, BioError } from "@/lib/bio";
import { NAME_CHANGE_DAYS, NAME_MAX, NameError } from "@/lib/names";

/** Your settings: display name, avatar, bio, email and appearance. Only you see it. */
export default function SettingsView() {
  const { user, displayName, bio, chooseBio, avatar, avatarChangedAt, chooseAvatar, chooseCustomAvatar, links, chooseLinks, chooseName, nameChangeOn, signOut, loading, emailVerified, resendVerification, refreshVerification } = useAuth();
  useDocumentTitle("Settings");

  if (loading) return <p className="muted page-note">Loading…</p>;
  if (!user) {
    return (
      <div className="card">
        <h1 className="card-title">Settings</h1>
        <p className="card-lede">Sign in to see your settings.</p>
        <Link className="btn btn-primary btn-block" href="/signin?next=%2Fsettings">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="account">
      <h1 className="page-title">Settings</h1>
      <NameCard
        displayName={displayName}
        chooseName={chooseName}
        waitUntil={displayName ? nameChangeOn() : null}
      />
      <AvatarCard
        name={displayName ?? user.email ?? "You"}
        current={avatar}
        changedAt={avatarChangedAt}
        choose={chooseAvatar}
        chooseCustom={chooseCustomAvatar}
        uid={user.uid}
      />
      <BioCard key={bio} bio={bio} save={chooseBio} />
      <LinksCard
  key={JSON.stringify(links)}
  links={links}
  save={chooseLinks}
/>
      <EmailCard
        email={user.email}
        verified={emailVerified}
        google={user.providerData.some((p) => p.providerId === "google.com")}
        resend={resendVerification}
        refresh={refreshVerification}
      />
      <section className="card" aria-labelledby="appearance-heading">
        <h2 className="card-title" id="appearance-heading">
          Appearance
        </h2>
        <ThemeToggle />
      </section>
      <button type="button" className="btn btn-outline account-signout" onClick={() => signOut()}>
        Sign out
      </button>
    </div>
  );
}

function AvatarCard({
  name,
  current,
  changedAt,
  choose,
  chooseCustom,
  uid,
}: {
  name: string;
  current: string | null;
  changedAt: Date | null;
  choose: (avatar: AvatarId) => Promise<void>;
  chooseCustom: (url: string) => Promise<void>;
  uid: string;
}) {
  const [picked, setPicked] = useState<string | null>(current);
  const [pack, setPack] = useState<PackId>(
    current && isAvatarId(current) ? (current.split("-")[0] as PackId) : PACKS[0].id,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  // The picker is only open while someone is choosing; otherwise the card shows the current avatar.
  const [open, setOpen] = useState(false);
  const waitUntil = nextAvatarChange(changedAt, new Date());

  async function save() {
    if (!picked) return;
    setBusy(true);
    setError(null);
    try {
      if (!isAvatarId(picked)) return;
      await choose(picked);
      setSaved(true);
      setOpen(false);
    } catch (err) {
      setError(err instanceof AvatarError ? err.message : "Couldn't save that avatar. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      await chooseCustom(await uploadAvatar(uid, file));
      setSaved(true);
      setOpen(false);
    } catch (err) {
      setError(err instanceof AvatarError ? err.message : "Couldn't save that avatar. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" aria-labelledby="avatar-heading">
      <h2 className="card-title" id="avatar-heading">
        Avatar
      </h2>
      {!open ? (
        <div className="avatar-current">
          <Avatar id={current} name={name} size="lg" />
          <button
            type="button"
            className="btn btn-outline"
            disabled={waitUntil !== null}
            onClick={() => {
              setPicked(current);
              setOpen(true);
              setSaved(false);
            }}
          >
            Change avatar
          </button>
          {waitUntil && (
            <p className="hint">You can change your avatar again {describeWhen(waitUntil, new Date())}.</p>
          )}
        </div>
      ) : (
        <>
          <p className="label" id="avatar-set-label">
            Avatar set
          </p>
          <div className="tabs" role="group" aria-labelledby="avatar-set-label">
            {PACKS.map((p) => (
              <button key={p.id} type="button" className="tab" aria-pressed={pack === p.id} onClick={() => setPack(p.id)}>
                {p.label}
              </button>
            ))}
          </div>
          <div className="avatar-grid" role="group" aria-label="Choose an avatar">
            {AVATARS.filter((a) => a.pack === pack).map((a) => (
              <button
                key={a.id}
                type="button"
                className="avatar-choice"
                aria-pressed={picked === a.id}
                aria-label={a.label}
                title={a.label}
                onClick={() => {
                  setPicked(a.id);
                  setError(null);
                }}
              >
                <Avatar id={a.id} name={name} size="lg" />
              </button>
            ))}
          </div>
          <div className="field">
            <label className="label" htmlFor="avatar-upload">
              Or upload your own
            </label>
            <input
              id="avatar-upload"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={busy}
              onChange={(e) => {
                void upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <p className="hint">PNG, JPG or WebP, under 2 MB. It shows as a circle. Pictures that break the rules get removed.</p>
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || !picked || picked === current || !isAvatarId(picked)}
              onClick={save}
            >
              {busy ? "Saving…" : "Save avatar"}
            </button>
            <button type="button" className="btn-link btn-link-action" onClick={() => setOpen(false)} disabled={busy}>
              Cancel
            </button>
          </div>
        </>
      )}
      {saved && (
        <p className="notice notice-success" role="status">
          Avatar saved.
        </p>
      )}
    </section>
  );
}

function BioCard({ bio, save }: { bio: string; save: (bio: string) => Promise<void> }) {
  const [value, setValue] = useState(bio);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await save(value);
      setSaved(true);
    } catch (err) {
      setError(err instanceof BioError ? err.message : "Couldn't save that. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" aria-labelledby="bio-heading">
      <h2 className="card-title" id="bio-heading">
        About you
      </h2>
      <form onSubmit={onSubmit} noValidate>
        <div className="field">
          <label className="label" htmlFor="account-bio">
            Bio{" "}
            {value.length > 0 && (
              <span className="counter" aria-hidden="true">
                {value.length} of {BIO_MAX} characters
              </span>
            )}
          </label>
          <textarea
            id="account-bio"
            className={error ? "input textarea input-error" : "input textarea"}
            rows={4}
            maxLength={BIO_MAX}
            placeholder="e.g. I run a Friday night table and collect odd NPCs."
            value={value}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "account-bio-error account-bio-hint" : "account-bio-hint"}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
              setSaved(false);
            }}
          />
          {error && (
            <p className="error field-error" id="account-bio-error" role="alert">
              {error}
            </p>
          )}
          <p className="hint" id="account-bio-hint">
            Shown on your profile. Plain text, no links.
          </p>
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy || value.trim() === bio}>
          {busy ? "Saving…" : "Save bio"}
        </button>
      </form>
      {saved && (
        <p className="notice notice-success" role="status">
          Bio saved.
        </p>
      )}
    </section>
  );
}

function LinksCard({
  links,
  save,
}: {
  links: { kofi?: string; twitter?: string; bluesky?: string; website?: string };
  save: (links: { kofi?: string; twitter?: string; bluesky?: string; website?: string }) => Promise<void>;
}) {
  const [kofi, setKofi] = useState(links.kofi ?? "");
  const [twitter, setTwitter] = useState(links.twitter ?? "");
  const [bluesky, setBluesky] = useState(links.bluesky ?? "");
  const [website, setWebsite] = useState(links.website ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const next: { kofi?: string; twitter?: string; bluesky?: string; website?: string } = {};
      if (kofi.trim()) next.kofi = kofi.trim();
      if (twitter.trim()) next.twitter = twitter.trim();
      if (bluesky.trim()) next.bluesky = bluesky.trim();
      if (website.trim()) next.website = website.trim();
      await save(next);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save those links.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" aria-labelledby="links-heading">
      <h2 className="card-title" id="links-heading">
        Links
      </h2>
      <p className="hint">Optional. Shown on your profile.</p>
      <form onSubmit={onSubmit}>
        <div className="field">
          <label className="label" htmlFor="link-kofi">Ko-fi</label>
          <input id="link-kofi" className="input" type="url" placeholder="https://ko-fi.com/..." value={kofi} onChange={(e) => { setKofi(e.target.value); setSaved(false); }} />
        </div>
        <div className="field">
          <label className="label" htmlFor="link-twitter">Twitter / X</label>
          <input id="link-twitter" className="input" type="url" placeholder="https://x.com/..." value={twitter} onChange={(e) => { setTwitter(e.target.value); setSaved(false); }} />
        </div>
        <div className="field">
          <label className="label" htmlFor="link-bluesky">Bluesky</label>
          <input id="link-bluesky" className="input" type="url" placeholder="https://bsky.app/..." value={bluesky} onChange={(e) => { setBluesky(e.target.value); setSaved(false); }} />
        </div>
        <div className="field">
          <label className="label" htmlFor="link-website">Website</label>
          <input id="link-website" className="input" type="url" placeholder="https://..." value={website} onChange={(e) => { setWebsite(e.target.value); setSaved(false); }} />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : "Save links"}
        </button>
      </form>
      {saved && <p className="notice notice-success" role="status">Links saved.</p>}
    </section>
  );
}

function EmailCard({
  email,
  verified,
  google,
  resend,
  refresh,
}: {
  email: string | null;
  verified: boolean;
  google: boolean;
  resend: () => Promise<void>;
  refresh: () => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function run(action: () => Promise<string | null>) {
    setBusy(true);
    setNote(null);
    try {
      setNote(await action());
    } catch {
      setNote("Couldn't do that just now. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" aria-labelledby="email-heading">
      <h2 className="card-title" id="email-heading">
        Email
      </h2>
      <p className="email-line">
        {email ?? "No email on this account"}{" "}
        <span className={verified ? "badge badge-ok" : "badge badge-warn"}>{verified ? "Verified" : "Not verified"}</span>
      </p>
      {!verified && (
        <>
          <p className="hint">Verify your email to stoke fires and upvote answers.</p>
          <div className="notice-actions">
            <button
              type="button"
              className="btn btn-outline"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await resend();
                  return "Sent. Check your inbox and spam folder.";
                })
              }
            >
              Resend the email
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={busy}
              onClick={() =>
                run(async () =>
                  (await refresh()) ? null : "We can't see that it's verified yet. Open the link in the email, then try again.",
                )
              }
            >
              I&apos;ve verified it
            </button>
          </div>
        </>
      )}
      {google && <p className="hint">You signed in with Google. We don&apos;t show your Google name.</p>}
      {note && (
        <p className="hint" role="status">
          {note}
        </p>
      )}
    </section>
  );
}

function NameCard({
  displayName,
  chooseName,
  waitUntil,
}: {
  displayName: string | null;
  chooseName: (name: string) => Promise<string>;
  waitUntil: Date | null;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setBusy(true);
    try {
      await chooseName(value);
      setValue("");
      setSaved(true);
    } catch (err) {
      setError(err instanceof NameError ? err.message : "Couldn't save that name. Try again.");
      input.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" aria-labelledby="name-heading">
      <h2 className="card-title" id="name-heading">
        Display name
      </h2>
      {displayName && (
        <>
          <p className="label">Current name</p>
          <p className="account-name">
            <strong>{displayName}</strong>
          </p>
          <p className="hint">Shown on your fires and answers.</p>
        </>
      )}

      {waitUntil ? (
        <div className="name-cooldown">
          <button type="button" className="btn btn-outline" disabled>
            Change name
          </button>
          <span className="hint">
            You can change it again on{" "}
            {waitUntil.toLocaleDateString(undefined, { day: "numeric", month: "long" })}.
          </span>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate>
          <div className="field">
            <label className="label" htmlFor="account-name">
              {displayName ? "New display name" : "Choose a display name"}
            </label>
            <input
              id="account-name"
              ref={input}
              className={error ? "input input-error" : "input"}
              type="text"
              maxLength={NAME_MAX}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder="e.g. Marrow"
              value={value}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "account-name-error account-name-hint" : "account-name-hint"}
              onChange={(e) => {
                setValue(e.target.value);
                setError(null);
                setSaved(false);
              }}
            />
            {error && (
              <p className="error" id="account-name-error" role="alert">
                {error}
              </p>
            )}
            <p className="hint" id="account-name-hint">
              {displayName ? (
                <>Pick a name that isn&apos;t your real name. You can change it once every {NAME_CHANGE_DAYS}&nbsp;days.</>
              ) : (
                <>
                  Pick a name that isn&apos;t your real name. If you change your mind straight away you can fix it once,
                  then it can change once every {NAME_CHANGE_DAYS}&nbsp;days.
                </>
              )}
            </p>
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy || value.trim() === ""}>
            {busy ? "Saving…" : displayName ? "Change display name" : "Save display name"}
          </button>
        </form>
      )}
      {saved && (
        <p className="notice notice-success" role="status">
          Display name saved.
        </p>
      )}
    </section>
  );
}

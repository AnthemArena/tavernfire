import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { NameError, nameKey, nextNameChange, validateName } from "@/lib/names";
import { BioError, validateBio } from "@/lib/bio";
import { describeWhen, isCustomAvatar, nextAvatarChange, type AvatarId } from "@/lib/avatars";
import { LinkError, cleanLinks, readLinks, type Links } from "@/lib/links";

export type Profile = {
  displayName: string | null;
  nameKey: string | null;
  nameChangedAt: Date | null;
  /** The preset avatar the member chose, or null (the first letter of the name is shown). */
  avatar: string | null;
  avatarChangedAt: Date | null;
  /** The member's "about me" text; empty when they have not written one. */
  bio: string;
  links: Links;

  /** Experience points, kept by a Cloud Function (never written by the app). */
  xp: number;
};

export const EMPTY_PROFILE: Profile = { displayName: null, nameKey: null, nameChangedAt: null, avatar: null, avatarChangedAt: null, bio: "", links: {}, xp: 0 };

export async function loadProfile(uid: string): Promise<Profile> {
  const snap = await getDoc(doc(getDb(), "users", uid));
  const d = snap.data();
  if (!d) return EMPTY_PROFILE;
  return {
    displayName: typeof d.displayName === "string" ? d.displayName : null,
    nameKey: typeof d.nameKey === "string" ? d.nameKey : null,
    nameChangedAt: d.nameChangedAt?.toDate?.() ?? null,
    avatar: typeof d.avatar === "string" ? d.avatar : null,
    avatarChangedAt: d.avatarChangedAt?.toDate?.() ?? null,
    bio: typeof d.bio === "string" ? d.bio : "",
    links: readLinks(d.links),
    xp: typeof d.xp === "number" && d.xp > 0 ? d.xp : 0,
  };
}

/**
 * Claim a display name: reserve it (displayNames), point the profile at it,
 * then release the old one. Throws a NameError with a message to show.
 */
export async function claimName(uid: string, raw: string, current: Profile): Promise<Profile> {
  const name = validateName(raw);
  const key = nameKey(name);
  if (current.displayName === name) return current;

  const wait = nextNameChange(current.nameChangedAt, new Date());
  if (wait) {
    throw new NameError(
      `You can change your name again on ${wait.toLocaleDateString(undefined, { day: "numeric", month: "long" })}.`,
    );
  }

  const db = getDb();
  const lookup = doc(db, "displayNames", key);
  const existing = await getDoc(lookup);
  if (existing.exists() && existing.data().uid !== uid) {
    throw new NameError("That name is taken. Try another.");
  }
  if (!existing.exists()) {
    try {
      await setDoc(lookup, { uid, displayName: name, createdAt: serverTimestamp() });
    } catch {
      const again = await getDoc(lookup).catch(() => null);
      if (again?.exists() && again.data().uid !== uid) {
        throw new NameError("That name is taken. Try another.");
      }
      throw new NameError("Couldn't save that name. Check your connection and try again.");
    }
  }
  // The very first choice does not start the 7-day lock, so a typo can be fixed once.
  const first = current.displayName === null;
  try {
    await updateDoc(
      doc(db, "users", uid),
      first
        ? { displayName: name, nameKey: key }
        : { displayName: name, nameKey: key, nameChangedAt: serverTimestamp() },
    );
  } catch {
    throw new NameError("Couldn't save that name. Try again.");
  }
  if (current.nameKey && current.nameKey !== key) {
    // Best effort: a leftover old claim only holds a name nobody is using.
    await deleteDoc(doc(db, "displayNames", current.nameKey)).catch(() => {});
  }
  return { ...current, displayName: name, nameKey: key, nameChangedAt: first ? null : new Date() };
}

export class AvatarError extends Error {}

/** Save a preset avatar on the profile. A function then copies it onto the member's posts. */
export async function saveAvatar(uid: string, avatar: AvatarId, current: Profile): Promise<Profile> {
  if (current.avatar === avatar) return current;
  const wait = nextAvatarChange(current.avatarChangedAt, new Date());
  if (wait) {
    throw new AvatarError(
      `You can change your avatar again ${describeWhen(wait, new Date())}.`,
    );
  }
  try {
    await updateDoc(doc(getDb(), "users", uid), { avatar, avatarChangedAt: serverTimestamp() });
  } catch {
    throw new AvatarError("Couldn't save that avatar. Try again.");
  }
  return { ...current, avatar, avatarChangedAt: new Date() };
}

/** Save a custom avatar URL. Same cooldown and fields as a pack avatar. */
export async function saveCustomAvatar(uid: string, url: string, current: Profile): Promise<Profile> {
  if (current.avatar === url) return current;
  if (!isCustomAvatar(url)) throw new AvatarError("Couldn't save that avatar. Try again.");
  const wait = nextAvatarChange(current.avatarChangedAt, new Date());
  if (wait) {
    throw new AvatarError(
      `You can change your avatar again ${describeWhen(wait, new Date())}.`,
    );
  }
  try {
    await updateDoc(doc(getDb(), "users", uid), { avatar: url, avatarChangedAt: serverTimestamp() });
  } catch {
    throw new AvatarError("Couldn't save that avatar. Try again.");
  }
  return { ...current, avatar: url, avatarChangedAt: new Date() };
}

/** Save the "about me" text. Throws a BioError with a message to show. */
export async function saveBio(uid: string, raw: string, current: Profile): Promise<Profile> {
  const bio = validateBio(raw);
  if (bio === current.bio) return current;
  try {
    await updateDoc(doc(getDb(), "users", uid), { bio });
  } catch {
    throw new BioError("Couldn't save that. Try again.");
  }
  return { ...current, bio };
}

/** Save optional social links. Empty object clears them. */
export async function saveLinks(
  uid: string,
  raw: Links,
  current: Profile,
): Promise<Profile> {
  const links = cleanLinks(raw); // throws a LinkError with a message to show
  try {
    await updateDoc(doc(getDb(), "users", uid), { links });
  } catch {
    throw new LinkError("Couldn't save those links. Try again.");
  }
  return { ...current, links };
}

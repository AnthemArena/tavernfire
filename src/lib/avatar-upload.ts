import { getDownloadURL, getStorage, ref, uploadBytes } from "firebase/storage";
import { getFirebaseApp } from "@/lib/firebase";
import { AVATAR_UPLOAD_MAX_BYTES } from "@/lib/avatars";
import { AvatarError } from "@/lib/display-name";

/** The picture types we accept. SVG is left out on purpose: it can carry scripts. */
const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

/** Upload a custom avatar to our bucket and return its download URL. Throws an AvatarError to show. */
export async function uploadAvatar(uid: string, file: File): Promise<string> {
  const ext = TYPES[file.type];
  if (!ext) throw new AvatarError("Choose a PNG, JPG or WebP picture.");
  if (file.size > AVATAR_UPLOAD_MAX_BYTES) throw new AvatarError("The picture must be under 2 MB.");
  try {
    const storageRef = ref(getStorage(getFirebaseApp()), `avatars/${uid}/${Date.now()}.${ext}`);
    await uploadBytes(storageRef, file, { contentType: file.type });
    return await getDownloadURL(storageRef);
  } catch {
    throw new AvatarError("Couldn't upload that picture. Try again.");
  }
}

"use client";

import { useState } from "react";
import Avatar from "@/components/Avatar";
import AvatarPicker from "@/components/AvatarPicker";
import type { AvatarId } from "@/lib/avatars";

/**
 * An optional avatar choice shown next to someone's first display name. Closed by default;
 * the choice is saved with the name, and can be changed any time in Settings.
 */
export default function FirstAvatarField({
  value,
  onChange,
  name,
}: {
  value: AvatarId | null;
  onChange: (id: AvatarId) => void;
  name: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="field first-avatar">
      {!open ? (
        <div className="avatar-current">
          {value && <Avatar id={value} name={name || "You"} size="md" />}
          <button type="button" className="btn btn-outline" onClick={() => setOpen(true)} aria-expanded={false}>
            {value ? "Change avatar" : "Choose an avatar (optional)"}
          </button>
        </div>
      ) : (
        <>
          <AvatarPicker value={value} onChange={onChange} name={name || "You"} />
          <button type="button" className="btn-link btn-link-action" onClick={() => setOpen(false)} aria-expanded={true}>
            Done
          </button>
        </>
      )}
      <p className="hint">Shown next to your name. You can change it any time in Settings.</p>
    </div>
  );
}

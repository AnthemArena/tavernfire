"use client";

import { useId, useState } from "react";
import Avatar from "@/components/Avatar";
import { AVATARS, PACKS, type AvatarId, type PackId } from "@/lib/avatars";

/** The avatar sets as tabs, with the pictures of the chosen set below. Used in Settings and when someone first picks a name. */
export default function AvatarPicker({
  value,
  onChange,
  name,
}: {
  value: AvatarId | null;
  onChange: (id: AvatarId) => void;
  /** For the letter shown if a picture fails to load. */
  name: string;
}) {
  const labelId = useId();
  const [pack, setPack] = useState<PackId>(value ? (value.split("-")[0] as PackId) : PACKS[0].id);
  return (
    <>
      <p className="label" id={labelId}>
        Avatar set
      </p>
      <div className="tabs" role="group" aria-labelledby={labelId}>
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
            aria-pressed={value === a.id}
            aria-label={a.label}
            title={a.label}
            onClick={() => onChange(a.id)}
          >
            <Avatar id={a.id} name={name} size="lg" />
          </button>
        ))}
      </div>
    </>
  );
}

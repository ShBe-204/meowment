import { CAT_LABELS, CAT_TYPES, HEARTS, type ProfileInput } from "@/lib/meowment/types";
import { cn } from "@/lib/utils";
import { PixelCat } from "./pixel-cat";
import { FieldLabel, PixelHeart } from "./ui";

export const blankProfile: ProfileInput = { nickname: "", bio: "", cat: "orange", heart: "green" };

/** Nickname, cat and favourite heart: one cat profile per person per space. */
export function ProfileFields({ value, onChange }: { value: ProfileInput; onChange: (next: ProfileInput) => void }) {
  return (
    <div className="space-y-4">
      <FieldLabel label="Your nickname">
        <input
          className="field"
          value={value.nickname}
          onChange={(e) => onChange({ ...value, nickname: e.target.value })}
          maxLength={30}
          placeholder="What do your friends call you?"
          required
        />
      </FieldLabel>
      <fieldset>
        <legend className="mb-1 text-sm font-bold text-ink">Choose your cat</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {CAT_TYPES.map((cat) => (
            <label
              key={cat}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 bg-paper p-2 text-center text-xs font-bold transition",
                value.cat === cat ? "border-olive bg-accent shadow-[0_3px_0_0_var(--olive)]" : "border-border hover:border-earth",
              )}
            >
              <input
                type="radio"
                name="cat"
                className="sr-only"
                checked={value.cat === cat}
                onChange={() => onChange({ ...value, cat })}
              />
              <PixelCat type={cat} size={52} animate={value.cat === cat} />
              <span>{CAT_LABELS[cat]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1 text-sm font-bold text-ink">Your favorite heart</legend>
        <div className="flex flex-wrap gap-2">
          {HEARTS.map((heart) => (
            <label
              key={heart}
              className={cn(
                "flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border-2 bg-paper transition",
                value.heart === heart ? "border-olive bg-accent shadow-[0_3px_0_0_var(--olive)]" : "border-border hover:border-earth",
              )}
            >
              <input
                type="radio"
                name="heart"
                className="sr-only"
                checked={value.heart === heart}
                onChange={() => onChange({ ...value, heart })}
              />
              <PixelHeart color={heart} size={22} />
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

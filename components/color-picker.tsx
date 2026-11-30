import { cn } from "@/lib/utils";
import { PageColor } from "@/lib/page-color";

// The page color choice: one radio per color, shown as a named swatch. Each
// swatch takes its color from [data-page-color], so it follows dark mode.
// Uncontrolled in forms (defaultValue); /new controls it to update its preview.
type Selection =
  | { defaultValue: PageColor; value?: never; onChange?: never }
  | {
      defaultValue?: never;
      value: PageColor;
      onChange: (color: PageColor) => void;
    };

export function ColorPicker({
  name = "color",
  invalid,
  ...selection
}: {
  name?: string;
  invalid?: boolean;
} & Selection) {
  return (
    <fieldset
      className="flex flex-col gap-3"
      aria-describedby="color-hint"
      aria-invalid={invalid || undefined}
    >
      <legend className="mb-3 text-sm leading-none font-medium">Color</legend>
      <div className="grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-8">
        {PageColor.all.map((color) => (
          <label
            key={color}
            data-page-color={color}
            className="group flex cursor-pointer flex-col items-center gap-1.5"
          >
            <input
              type="radio"
              name={name}
              value={color}
              {...(selection.onChange
                ? {
                    checked: color === selection.value,
                    onChange: () => selection.onChange(color),
                  }
                : { defaultChecked: color === selection.defaultValue })}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "size-9 rounded-full bg-tint-deep ring-offset-2 ring-offset-background transition-[box-shadow,transform] duration-150 ease-out",
                "group-active:scale-95 peer-checked:ring-2 peer-checked:ring-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-tint",
              )}
            />
            <span className="text-xs text-muted-foreground peer-checked:font-medium peer-checked:text-foreground">
              {PageColor.spec(color).label}
            </span>
          </label>
        ))}
      </div>
      <p id="color-hint" className="text-xs text-muted-foreground">
        Used for the page&apos;s buttons, links and Home Screen icon.
      </p>
    </fieldset>
  );
}

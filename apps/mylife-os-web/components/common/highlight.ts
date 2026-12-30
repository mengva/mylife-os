// Gray text is too weak on the highlight (docs/ui/ACCESSIBILITY-STANDARD.md), so it gets the normal text color there.
// Buttons keep their own color: an icon needs less contrast than text.

/** For a row that is highlighted under the mouse. */
export const HIGHLIGHT_ON_HOVER = "hover:bg-brand-soft hover:[&_.text-muted-foreground:not(button)]:text-foreground"

/** For a row that is highlighted now: chosen, or playing. */
export const HIGHLIGHTED = "bg-brand-soft [&_.text-muted-foreground:not(button)]:text-foreground"

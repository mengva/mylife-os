import { Children, cloneElement, isValidElement, type AriaAttributes, type ReactNode } from "react"
import { Label } from "@workspace/ui/components/label"
import { RequiredMark } from "./required-mark"

interface Props {
  /** The same id as the control inside: it links the label, the hint and the error to that control. */
  id: string
  label: string
  error?: string
  hint?: string
  /** Shows a "*" after the label. Set it when the shared schema rejects an empty value. */
  required?: boolean
  children: ReactNode
}

type ControlProps = AriaAttributes & { id?: string }

/** Id of the hint or error text that belongs to the control `id`. */
export const fieldMessageId = (id: string) => `${id}-message`

/**
 * Label + control + validation message (the message comes from the shared Zod schema, in the user's language).
 *
 * The control that is a direct child with the same `id` is linked to its message, and marked as wrong while there
 * is an error. A control deeper inside sets `aria-invalid` and `aria-describedby` (`fieldMessageId`) itself.
 */
export function FormField({ id, label, error, hint, required, children }: Props) {
  const messageId = error || hint ? fieldMessageId(id) : undefined

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="gap-0">
        {label}
        {required && <RequiredMark />}
      </Label>
      {Children.map(children, (child) =>
        isValidElement<ControlProps>(child) && child.props.id === id
          ? cloneElement(child, {
              "aria-invalid": error ? true : child.props["aria-invalid"],
              "aria-describedby": child.props["aria-describedby"] ?? messageId,
            })
          : child
      )}
      {error ? (
        <p id={messageId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : (
        hint && (
          <p id={messageId} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

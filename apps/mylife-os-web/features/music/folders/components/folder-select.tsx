"use client"

import { useState } from "react"
import { FolderPlus } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { fieldMessageId, FormField } from "@/components/common/form-field"
import { useFolderMutations, useFolders } from "../hooks/use-folders"
import { NS } from "../folders.constants"
import { FolderNameField } from "./folder-name-field"

interface Props {
  id: string
  /** null = in no folder. */
  value: string | null
  onChange: (folderId: string | null) => void
  error?: string
  disabled?: boolean
}

/** The folder of a song: one of the caller's, a new one, or none. */
export function FolderSelect({ id, value, onChange, error, disabled = false }: Props) {
  const { t } = useT(NS)
  const { folders, isLoading, isError } = useFolders()
  const { create } = useFolderMutations()
  const [creating, setCreating] = useState(false)

  return (
    <FormField id={id} label={t("label")} error={error} hint={t("hint")}>
      <div className="flex items-center gap-2">
        <NativeSelect
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={fieldMessageId(id)}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value || null)}
          disabled={disabled || isLoading || isError}
          className="min-w-0 flex-1"
        >
          <NativeSelectOption value="">{t("none")}</NativeSelectOption>
          {folders.map((folder) => (
            <NativeSelectOption key={folder.id} value={folder.id}>
              {folder.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {!creating && (
          <Button type="button" variant="outline" onClick={() => setCreating(true)} disabled={disabled}>
            <FolderPlus className="size-4" />
            {t("new")}
          </Button>
        )}
      </div>
      {creating && (
        <FolderNameField
          onSave={async (name) => {
            const folder = await create(name)
            onChange(folder.id)
            setCreating(false)
          }}
          onCancel={() => setCreating(false)}
        />
      )}
    </FormField>
  )
}

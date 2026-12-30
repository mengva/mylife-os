"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Check, MessageCircle, Search, UserPlus, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { getChatFriendsValidation, type ZodValidationSearchFriends } from "@workspace/shared/schema/chat"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useFriendSearch } from "../hooks/use-friends"
import { NS } from "../friends.constants"
import type { FriendSearchResult } from "../friends.types"
import { FriendRow } from "./friend-row"

interface Props {
  onAdd: (userId: string) => Promise<unknown>
  onAccept: (friendshipId: string) => Promise<unknown>
  onDecline: (friendshipId: string) => Promise<unknown>
  onCancel: (friendshipId: string) => Promise<unknown>
  onUnblock: (userId: string) => Promise<unknown>
  onMessage: (userId: string) => void
}

export function FriendSearchCard({ onAdd, onAccept, onDecline, onCancel, onUnblock, onMessage }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const { search, hasSearched, result, isSearching } = useFriendSearch()
  const { register, handleSubmit, formState } = useForm<ZodValidationSearchFriends>({
    resolver: zodResolver(getChatFriendsValidation(locale).zodValidationSearchFriends),
    defaultValues: { query: "" },
  })
  const error = formState.errors.query?.message

  const run = (action: Promise<unknown>) => action.catch(() => undefined)

  const actionsFor = (found: FriendSearchResult) => {
    const { user, relation, friendshipId } = found
    switch (relation) {
      case "NONE":
        return (
          <Button size="sm" onClick={() => run(onAdd(user.id))}>
            <UserPlus className="size-4" />
            {t("actions.addFriend")}
          </Button>
        )
      case "FRIEND":
        return (
          <Button size="sm" onClick={() => onMessage(user.id)}>
            <MessageCircle className="size-4" />
            {t("actions.message")}
          </Button>
        )
      case "REQUEST_SENT":
        return friendshipId ? (
          <Button size="sm" variant="outline" onClick={() => run(onCancel(friendshipId))}>
            {t("actions.cancelRequest")}
          </Button>
        ) : null
      case "REQUEST_RECEIVED":
        return friendshipId ? (
          <>
            <Button size="sm" onClick={() => run(onAccept(friendshipId))}>
              <Check className="size-4" />
              {t("actions.accept")}
            </Button>
            <Button size="sm" variant="outline" onClick={() => run(onDecline(friendshipId))}>
              <X className="size-4" />
              {t("actions.decline")}
            </Button>
          </>
        ) : null
      case "BLOCKED":
        return (
          <Button size="sm" variant="outline" onClick={() => run(onUnblock(user.id))}>
            {t("actions.unblock")}
          </Button>
        )
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <h2 className="font-semibold">{t("searchTitle")}</h2>
      <p className="mb-3 text-sm text-muted-foreground">{t("searchHint")}</p>
      <form className="flex flex-wrap gap-2" onSubmit={handleSubmit((values) => search(values.query))} noValidate>
        <div className="min-w-0 flex-1">
          <Input
            {...register("query")}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "friend-search-error" : undefined}
            autoComplete="off"
          />
          {error && (
            <p id="friend-search-error" role="alert" className="mt-1.5 text-xs text-destructive">
              {error}
            </p>
          )}
        </div>
        <Button type="submit" disabled={isSearching}>
          <Search className="size-4" />
          {t("search")}
        </Button>
      </form>

      {hasSearched && !isSearching && (
        <div className="mt-3 border-t border-border">
          {result ? (
            <ul>
              <FriendRow
                user={result.user}
                subtitle={result.relation === "NONE" ? undefined : t(`relation.${result.relation}`)}
                actions={actionsFor(result)}
              />
            </ul>
          ) : (
            <p className="pt-3 text-sm text-muted-foreground">{t("noResult")}</p>
          )}
        </div>
      )}
    </section>
  )
}

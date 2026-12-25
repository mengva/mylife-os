"use client"

import { useT } from "next-i18next/client"
import { OTHER_CHANNEL_CODE } from "@workspace/shared/schema/finance"
import { COMMON_NS } from "../accounts.constants"
import type { FinanceAccount } from "../accounts.types"
import { joinAccountLabel } from "../accounts.utils"

type ChannelOf = Pick<FinanceAccount, "channelCode" | "channelName">

/** Names an account with its bank or e-wallet, so accounts with similar names can be told apart. */
export function useAccountLabel() {
  const { t } = useT(COMMON_NS)

  /** "BCEL One", the name the user wrote for another channel, or null. */
  const channelLabel = ({ channelCode, channelName }: ChannelOf): string | null => {
    if (!channelCode) return null
    if (channelCode === OTHER_CHANNEL_CODE && channelName) return channelName
    return t(`accountChannel.${channelCode}`)
  }

  /** "BCEL One · Savings", for lists where an account is chosen. */
  const accountLabel = (account: ChannelOf & Pick<FinanceAccount, "name">) =>
    joinAccountLabel(channelLabel(account), account.name)

  return { channelLabel, accountLabel }
}

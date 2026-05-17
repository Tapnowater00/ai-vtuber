import { FC } from 'react'
import { handleSendChatFn } from '@/features/chat/handlers'
import useTwitch from './useTwitch'

export const TwitchManager: FC = () => {
  const handleSendChat = handleSendChatFn()
  useTwitch({ handleSendChat })
  return null
}

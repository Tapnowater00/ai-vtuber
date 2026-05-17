import { useEffect, useRef, useCallback } from 'react'
import settingsStore from '@/features/stores/settings'
import homeStore from '@/features/stores/home'
import {
  TwitchChatClient,
  type TwitchComment,
} from '@/features/twitch/twitchChat'

interface Params {
  handleSendChat: (text: string, userName?: string) => Promise<void>
}

const useTwitch = ({ handleSendChat }: Params): void => {
  const twitchPlaying = settingsStore((s) => s.twitchPlaying)
  const twitchChannel = settingsStore((s) => s.twitchChannel)
  const twitchOAuthToken = settingsStore((s) => s.twitchOAuthToken)
  const twitchCommentInterval = settingsStore((s) => s.twitchCommentInterval)

  const handleSendChatRef = useRef(handleSendChat)
  handleSendChatRef.current = handleSendChat

  const commentBufferRef = useRef<TwitchComment[]>([])
  const isProcessingRef = useRef(false)
  const clientRef = useRef<TwitchChatClient | null>(null)

  // Drain the buffer and send one comment at a time, matching YouTube pattern
  const processBuffer = useCallback(async () => {
    const ss = settingsStore.getState()
    const hs = homeStore.getState()

    if (
      isProcessingRef.current ||
      hs.chatProcessing ||
      hs.chatProcessingCount > 0 ||
      !ss.twitchMode ||
      !ss.twitchPlaying
    ) {
      return
    }

    const buffer = commentBufferRef.current
    if (buffer.length === 0) return

    // Pick a random comment from the buffer (same strategy as YouTube mode)
    const idx = Math.floor(Math.random() * buffer.length)
    const comment = buffer.splice(idx, 1)[0]

    isProcessingRef.current = true
    try {
      await handleSendChatRef.current(comment.userComment, comment.userName)
    } finally {
      isProcessingRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!twitchPlaying || !twitchChannel) return

    // Connect IRC client and push comments into buffer
    const client = new TwitchChatClient(
      twitchChannel,
      twitchOAuthToken,
      (comment) => {
        commentBufferRef.current.push(comment)
      }
    )
    clientRef.current = client
    client.connect()

    // Poll buffer on interval, same as YouTube
    const intervalId = setInterval(processBuffer, twitchCommentInterval * 1000)

    return () => {
      clearInterval(intervalId)
      client.disconnect()
      clientRef.current = null
      commentBufferRef.current = []
    }
  }, [
    twitchPlaying,
    twitchChannel,
    twitchOAuthToken,
    twitchCommentInterval,
    processBuffer,
  ])
}

export default useTwitch

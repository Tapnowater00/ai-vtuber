// Browser-native Twitch IRC over WebSocket.
// Anonymous (read-only) when oauthToken is omitted.

export interface TwitchComment {
  userName: string
  userComment: string
  isMod: boolean
  isSub: boolean
}

type OnCommentFn = (comment: TwitchComment) => void

const IRC_WS_URL = 'wss://irc-ws.chat.twitch.tv:443'

export class TwitchChatClient {
  private ws: WebSocket | null = null
  private channel: string
  private oauthToken: string
  private onComment: OnCommentFn
  private reconnectDelay = 2000
  private stopped = false

  constructor(channel: string, oauthToken: string, onComment: OnCommentFn) {
    this.channel = channel.toLowerCase().replace(/^#/, '')
    this.oauthToken = oauthToken
    this.onComment = onComment
  }

  connect(): void {
    this.stopped = false
    this.reconnectDelay = 2000
    this.open()
  }

  private open(): void {
    if (this.stopped) return
    this.ws = new WebSocket(IRC_WS_URL)

    this.ws.onopen = () => {
      this.reconnectDelay = 2000
      const nick = this.oauthToken
        ? 'aituberkit_bot'
        : `justinfan${Math.floor(Math.random() * 99999)}`
      if (this.oauthToken) {
        this.ws!.send(`PASS oauth:${this.oauthToken.replace(/^oauth:/i, '')}`)
      }
      this.ws!.send(`NICK ${nick}`)
      this.ws!.send('CAP REQ :twitch.tv/tags')
      this.ws!.send(`JOIN #${this.channel}`)
    }

    this.ws.onmessage = (event: MessageEvent) => {
      const lines: string[] = (event.data as string).split('\r\n')
      for (const line of lines) {
        if (!line) continue
        if (line.startsWith('PING')) {
          this.ws?.send('PONG :tmi.twitch.tv')
          continue
        }
        this.parseLine(line)
      }
    }

    this.ws.onclose = () => {
      if (this.stopped) return
      setTimeout(() => {
        this.reconnectDelay = Math.min(this.reconnectDelay * 2, 30_000)
        this.open()
      }, this.reconnectDelay)
    }

    this.ws.onerror = () => {
      this.ws?.close()
    }
  }

  private parseLine(line: string): void {
    // Lines look like:
    // @badge-info=...;badges=...;mod=0;subscriber=0;display-name=Foo :foo!foo@foo.tmi.twitch.tv PRIVMSG #channel :message
    if (!line.includes('PRIVMSG')) return

    const tagSection = line.startsWith('@') ? line.split(' ')[0].slice(1) : ''
    const tags = parseTags(tagSection)

    const msgMatch = line.match(/PRIVMSG #\S+ :(.*)$/)
    if (!msgMatch) return
    const text = msgMatch[1].trim()

    if (!text || text.startsWith('!') || text.startsWith('/')) return

    this.onComment({
      userName: tags['display-name'] || tags['login'] || 'viewer',
      userComment: text,
      isMod: tags['mod'] === '1',
      isSub: tags['subscriber'] === '1',
    })
  }

  disconnect(): void {
    this.stopped = true
    this.ws?.close()
    this.ws = null
  }
}

function parseTags(tagStr: string): Record<string, string> {
  const result: Record<string, string> = {}
  if (!tagStr) return result
  for (const pair of tagStr.split(';')) {
    const eq = pair.indexOf('=')
    if (eq === -1) continue
    result[pair.slice(0, eq)] = pair.slice(eq + 1)
  }
  return result
}

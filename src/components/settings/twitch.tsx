import { useTranslation } from 'react-i18next'
import settingsStore from '@/features/stores/settings'
import { ToggleSwitch } from '../toggleSwitch'

const Twitch = () => {
  const twitchMode = settingsStore((s) => s.twitchMode)
  const twitchChannel = settingsStore((s) => s.twitchChannel)
  const twitchOAuthToken = settingsStore((s) => s.twitchOAuthToken)
  const twitchCommentInterval = settingsStore((s) => s.twitchCommentInterval)

  const { t } = useTranslation()

  const handleChangeTwitchMode = (enabled: boolean) => {
    settingsStore.setState({ twitchMode: enabled })
    if (!enabled) {
      settingsStore.setState({ twitchPlaying: false })
    }
  }

  return (
    <>
      <div className="flex items-center mb-6">
        <h2 className="text-2xl font-bold">{t('TwitchSettings')}</h2>
      </div>

      <div className="mb-4 text-xl font-bold">{t('TwitchMode')}</div>
      <div className="my-2">
        <ToggleSwitch enabled={twitchMode} onChange={handleChangeTwitchMode} />
      </div>

      {twitchMode && (
        <>
          <div className="mt-6">
            <div className="my-4 text-xl font-bold">{t('TwitchChannel')}</div>
            <input
              className="text-text1 bg-surface1 rounded-lg w-full px-4 py-2 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary"
              type="text"
              placeholder="your_channel_name"
              value={twitchChannel}
              onChange={(e) =>
                settingsStore.setState({ twitchChannel: e.target.value })
              }
            />
            <div className="mt-2 text-sm text-gray-500">
              {t('TwitchChannelInfo')}
            </div>
          </div>

          <div className="mt-6">
            <div className="my-4 text-xl font-bold">
              {t('TwitchOAuthToken')}
            </div>
            <input
              className="text-text1 bg-surface1 rounded-lg w-full px-4 py-2 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary"
              type="password"
              placeholder="oauth:xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              value={twitchOAuthToken}
              onChange={(e) =>
                settingsStore.setState({ twitchOAuthToken: e.target.value })
              }
            />
            <div className="mt-2 text-sm text-gray-500">
              {t('TwitchOAuthTokenInfo')}
            </div>
          </div>

          <div className="mt-6">
            <div className="my-4 text-xl font-bold">
              {t('TwitchCommentInterval')}
            </div>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min={1}
                max={30}
                step={1}
                value={twitchCommentInterval}
                className="flex-1"
                onChange={(e) =>
                  settingsStore.setState({
                    twitchCommentInterval: Number(e.target.value),
                  })
                }
              />
              <span className="w-16 text-right">
                {twitchCommentInterval}
                {t('Seconds')}
              </span>
            </div>
          </div>
        </>
      )}
    </>
  )
}

export default Twitch

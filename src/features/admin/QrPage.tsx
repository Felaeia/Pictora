import { TriangleAlert } from 'lucide-react'
import { registrationUrl, useSettings } from './studioSettings'
import { qrSvg, wifiPayload } from '../../utils/qrImage'

function Code({ title, hint, payload }: { title: string; hint: string; payload: string }) {
  return (
    <figure className="panel flex flex-col items-center p-5 text-center">
      <div className="w-full max-w-[22rem] rounded-lg bg-white p-2" role="img" aria-label={title} dangerouslySetInnerHTML={{ __html: qrSvg(payload) }} />
      <figcaption className="mt-3">
        <span className="block text-lg font-bold">{title}</span>
        <span className="block text-muted">{hint}</span>
      </figcaption>
    </figure>
  )
}

export default function QrPage() {
  const { settings, loaded } = useSettings()
  const url = registrationUrl(settings)
  const localOnly = /\/\/(localhost|127\.|\[::1\])/.test(url)

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6">
      <h1 className="text-xl">QR codes for clients</h1>
      <p className="mt-1 text-muted">Show this page on the counter tablet or print it. Scan the first code to join the studio Wi-Fi, then the second to register.</p>

      {localOnly && (
        <p className="mt-4 flex items-start gap-2 rounded-lg bg-warn-wash px-3 py-2 font-medium text-warn">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" />
          This address only works on this computer. Set the studio address in Admin, Studio and QR, or open this page from another device on the Wi-Fi.
        </p>
      )}
      {loaded && !settings?.wifi_ssid && (
        <p className="mt-4 rounded-lg bg-warn-wash px-3 py-2 font-medium text-warn">The Wi-Fi name is not set yet. Add it in Admin, Studio and QR.</p>
      )}

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <Code
          title="Join the studio Wi-Fi"
          hint={settings?.wifi_ssid ? `Network: ${settings.wifi_ssid}` : 'Network not set'}
          payload={wifiPayload(settings?.wifi_ssid ?? '', settings?.wifi_password ?? '', settings?.wifi_security ?? 'WPA')}
        />
        <Code title="Open the registration form" hint={url} payload={url} />
      </div>
    </main>
  )
}

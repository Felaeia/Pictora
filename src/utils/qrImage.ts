import qrcode from 'qrcode-generator'

/** An SVG string for a QR code. Generated locally, so it works offline. */
export function qrSvg(text: string): string {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  return qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true })
}

const escapeWifi = (s: string) => s.replace(/([\\;,:"])/g, '\\$1')

/** The standard Wi-Fi join string phones understand: WIFI:T:WPA;S:name;P:password;; */
export function wifiPayload(ssid: string, password: string, security: 'WPA' | 'WEP' | 'nopass'): string {
  const pass = security === 'nopass' ? '' : `P:${escapeWifi(password)};`
  return `WIFI:T:${security};S:${escapeWifi(ssid)};${pass};`
}

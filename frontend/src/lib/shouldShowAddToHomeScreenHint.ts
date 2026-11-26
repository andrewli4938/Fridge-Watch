const nonSafariIosBrowsers = /CriOS|FxiOS|EdgiOS|OPiOS|Ddg_ios|GSA/i

export function shouldShowAddToHomeScreenHint(userAgent: string, isStandalone: boolean): boolean {
  const isIPhone = /iPhone/i.test(userAgent)
  const isSafari = /Safari/i.test(userAgent) && !nonSafariIosBrowsers.test(userAgent)

  return isIPhone && isSafari && !isStandalone
}

export interface WebViewStatus {
  isMobile: boolean
  isBlockedWebView: boolean
  isAndroid: boolean
  detectedApp: 'zalo' | 'tiktok' | 'instagram' | 'messenger' | 'generic-webview' | 'browser'
  chromeIntentUrl?: string
}

/**
 * Classifies mobile in-app browsers so hostile WebViews (Zalo, TikTok, Instagram, Line, etc.)
 * are guided to open in Safari/Chrome where WebGL, Web Audio, and inline video work reliably.
 */
export function detectWebViewEnvironment(
  ua: string,
  maxTouchPoints: number,
  currentUrl: string,
): WebViewStatus {
  const isAndroid = /android/i.test(ua)
  const isDesktopOs = /windows nt|win64|x86_64|linux x86_64/i.test(ua)
  const isIpadDesktopMode = /macintosh/i.test(ua) && maxTouchPoints > 1
  const isMobile =
    /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(ua) ||
    isIpadDesktopMode ||
    (!isDesktopOs && !/macintosh/i.test(ua) && maxTouchPoints > 0)

  if (!isMobile) {
    return {
      isMobile: false,
      isBlockedWebView: false,
      isAndroid: false,
      detectedApp: 'browser',
    }
  }

  if (/FBAN|FBAV|FB_IAB/i.test(ua)) {
    return {
      isMobile: true,
      isBlockedWebView: false,
      isAndroid,
      detectedApp: 'messenger',
    }
  }

  let detectedApp: WebViewStatus['detectedApp'] = 'browser'
  if (/Zalo/i.test(ua)) {
    detectedApp = 'zalo'
  } else if (/musical_ly|TikTok|BytedanceWebview/i.test(ua)) {
    detectedApp = 'tiktok'
  } else if (/Instagram/i.test(ua)) {
    detectedApp = 'instagram'
  } else if (/Snapchat|Line\/|MicroMessenger|Threads/i.test(ua)) {
    detectedApp = 'generic-webview'
  } else {
    const isMainstream = /Chrome\/|Safari\/|Firefox\/|SamsungBrowser\/|EdgA\//i.test(ua) && !/wv\)/.test(ua)
    if (!isMainstream) {
      detectedApp = 'generic-webview'
    }
  }

  const isBlockedWebView = detectedApp !== 'browser'
  const stripped = currentUrl.replace(/^https?:\/\//i, '')
  const chromeIntentUrl =
    isBlockedWebView && isAndroid && stripped
      ? `intent://${stripped}#Intent;scheme=https;package=com.android.chrome;end`
      : undefined

  return {
    isMobile,
    isBlockedWebView,
    isAndroid,
    detectedApp,
    chromeIntentUrl,
  }
}

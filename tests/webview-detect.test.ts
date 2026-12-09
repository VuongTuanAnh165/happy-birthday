import { describe, it, expect } from 'vitest'
import { detectWebViewEnvironment } from '../shared/utils/webview-detect'

describe('detectWebViewEnvironment (Review Focus #2)', () => {
  it('blocks Zalo and TikTok on mobile and builds Android Chrome intent URL', () => {
    const zalo = detectWebViewEnvironment(
      'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Zalo/24.0',
      5,
      'https://gift.vercel.app/?for=be',
    )
    expect(zalo.isMobile).toBe(true)
    expect(zalo.isBlockedWebView).toBe(true)
    expect(zalo.isAndroid).toBe(true)
    expect(zalo.detectedApp).toBe('zalo')
    expect(zalo.chromeIntentUrl).toBe(
      'intent://gift.vercel.app/?for=be#Intent;scheme=https;package=com.android.chrome;end',
    )

    const tiktok = detectWebViewEnvironment(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) musical_ly_32.0.0 BytedanceWebview',
      5,
      'https://gift.vercel.app',
    )
    expect(tiktok.isBlockedWebView).toBe(true)
    expect(tiktok.detectedApp).toBe('tiktok')
    expect(tiktok.chromeIntentUrl).toBeUndefined()
  })

  it('allows Facebook Messenger IAB, Mobile Safari, and Desktop browsers', () => {
    const msg = detectWebViewEnvironment(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) FBAN/FBIOS;FB_IAB/FB4A',
      5,
      'https://gift.vercel.app',
    )
    const safari = detectWebViewEnvironment(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Version/17.0 Mobile/15E148 Safari/604.1',
      5,
      'https://gift.vercel.app',
    )
    const desktop = detectWebViewEnvironment(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36',
      5,
      'https://gift.vercel.app',
    )
    expect(msg.isBlockedWebView).toBe(false)
    expect(msg.detectedApp).toBe('messenger')
    expect(safari.isBlockedWebView).toBe(false)
    expect(safari.detectedApp).toBe('browser')
    expect(desktop.isMobile).toBe(false)
    expect(desktop.isBlockedWebView).toBe(false)
  })
})

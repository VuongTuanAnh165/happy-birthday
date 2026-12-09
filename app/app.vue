<script setup lang="ts">
const config = useRuntimeConfig()

useSeoMeta({
  title: 'Vũ Trụ Của Riêng Em | Chúc Mừng Sinh Nhật Bé Yêu',
  ogTitle: 'Có một món quà bí mật anh dành riêng cho em tối nay ✨',
  description: 'Mở nhẹ nhé bé yêu — có bánh kem, pháo hoa, kỷ niệm của tụi mình và một lá thư anh viết riêng cho em.',
  ogDescription: 'Mở nhẹ nhé bé yêu — có bánh kem, pháo hoa, kỷ niệm của tụi mình và một lá thư anh viết riêng cho em.',
  twitterCard: 'summary_large_image',
})

if (config.public.gtagId) {
  useHead({
    script: [
      {
        src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.public.gtagId)}`,
        async: true,
      },
      {
        innerHTML: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(config.public.gtagId)});`,
      },
    ],
  })
}
</script>

<template>
  <div class="relative min-h-[100dvh] bg-[var(--bg-cosmos-deep)] text-[var(--text-primary)]">
    <InAppBrowserGuard />
    <NuxtPage />
  </div>
</template>

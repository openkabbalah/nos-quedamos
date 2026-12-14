import Script from "next/script"

export function GoogleTag() {
  const id = (process.env.NEXT_PUBLIC_GTM_ID ?? "GTM-KQFL5334").trim()
  if (!id) return null

  return (
    <>
      <Script
        async
        src={`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`}
        strategy="afterInteractive"
      />
      <Script id="google-tag-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
      </Script>
    </>
  )
}

# Sitemap

## Customer (`apps/web`)
`/` · `/catalog` · `/catalog/[category]` · `/search` · `/product/[slug]` · `/store/[slug]` · `/compare` · `/cart` · `/checkout`
`/order/[id]` · `/orders` · `/wishlist` · `/returns` · `/notifications` · `/support` · `/track/[id]`
`/account` · `/account/addresses` · `/account/settings` · `/login` · `/legal/{offer,privacy,returns}`
Locale prefix: `/uz` (default, unprefixed), `/ru`, `/en`.

## Seller (`/seller`)
login · dashboard · products (+create, [id]) · inventory · orders (+[id]) · returns · customers · reviews · promotions · advertising · analytics · finance · payouts · store · settings · support · register · verification

## Admin (`/admin`)
login · dashboard · users · sellers (+[id]) · products · categories · orders · payments · refunds · finance · commissions · shipments · warehouses · promotions · advertising · reviews · disputes · support · cms · analytics · staff · roles · audit-logs · settings

## System
`/sitemap.xml` · `/robots.txt` · `/api/v1/*` (REST, OpenAPI at `/api/docs`) · `/api/v1/webhooks/{click,payme,uzcard,humo}`

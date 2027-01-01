# 3 chế độ build

Chọn lúc build bằng `VITE_PLATFORM`; không đổi được lúc chạy (không đọc URL hay localStorage).

| Lệnh | Mode | Mua bằng tiền thật | Quảng cáo |
|---|---|---|---|
| `npm run build` / `npm run build:portal` | `portal` | Không (`iap_disabled`) | SDK CrazyGames/Poki; thiếu SDK thì không thưởng |
| `npm run build:preview` (và `npm run dev`) | `preview` | Giả lập, có dòng "chưa trừ tiền thật" | Giả lập |
| `npm run build:android` | `android` | Google Play qua bridge; chưa gắn thì không bán | AdMob qua bridge |

- Không khai env hoặc khai sai → `portal`. Lưu ý: `.env*` có `VITE_PLATFORM` cũng được đọc khi chạy `vite` trực tiếp.
- **Chỉ đăng lên mạng bản `build` / `build:portal`.** Bản `preview` cho mua miễn phí.
- Link test phát đồ giả (`?wardrobe=demo`, `?vipDemo`, `?passDemo`, `?fxDemo`, `?loadout`, `?debug`…) chỉ phát ở `preview`.
- Mọi hàng trả phí đi qua `src/ui/purchase.ts`: cần `result.ok === true` **và** `capabilities.iap === true`.

## Gắn SDK cổng vào `src/adapters/html5Portal.ts`

Adapter đã gọi sẵn `window.CrazyGames.SDK.ad.requestAd` và `window.PokiSDK.rewardedBreak / commercialBreak`. Việc còn lại, làm riêng cho từng bản nộp cổng:

- **CrazyGames:** thêm `<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>` vào `<head>` của `index.html`, gọi `await window.CrazyGames.SDK.init()` trong `src/main.tsx` trước khi render.
- **Poki:** thêm `<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>`, gọi `PokiSDK.init()` rồi `PokiSDK.gameLoadingFinished()`.
- Cổng yêu cầu tắt tiếng và dừng game khi quảng cáo chạy (`adStarted` / trước `rewardedBreak`): **chưa làm**, cần nối trước khi nộp.
- Đối chiếu lại tên hàm với tài liệu SDK hiện hành trước khi nộp; chưa chạy thử với SDK thật.

## Gắn bridge Android vào `src/adapters/androidPlay.ts`

Gán `window.AndroidBridge` trước khi người chơi vào Cửa Hàng (plugin Capacitor hoặc lớp JS bọc `@JavascriptInterface`, vì interface thuần của WebView không trả Promise):

```ts
interface AndroidBridge {
  purchase(sku: string): Promise<{ ok: boolean }>;   // ok chỉ true khi Play xác nhận và đã acknowledge/consume
  restorePurchases(): Promise<string[]>;             // SKU còn quyền sở hữu
  getProductPrice(sku: string): { label: string; currency?: string } | null; // đồng bộ, lấy từ cache ProductDetails
  showRewarded(placement: string): Promise<{ rewarded: boolean }>;
  showInterstitial(placement: string): Promise<void>;
}
```

- SKU khai trên Play Console: bảng `PRODUCTS` trong `src/game/shop.ts` (xem `BUILD_STORE.md`).
- `getProductPrice` trả `null` thì nút mua của SKU đó ẩn.
- Giá Bộ Đồ trên Play là giá cố định (không trừ phần đã sở hữu như bản thử nghiệm).
- Khôi phục chỉ trả gói mua 1 lần và Bộ Đồ. Thẻ Tuần/Tháng cần bridge trả ngày hết hạn: **chưa làm**.
- Nên xác minh hóa đơn ở server trước khi trả `ok: true`.

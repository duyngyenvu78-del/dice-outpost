# Dice Outpost (Trạm Gác Xúc Xắc) — bàn giao đóng gói CH Play

Cập nhật 2027-01-01, theo mã trong thư mục làm việc (phần lớn thay đổi **chưa commit**).

**Trạng thái:** bản web chạy được; bản `android` bày đủ Cửa Hàng nhưng **chưa nối SDK thật**, nên mọi nút mua và xem quảng cáo chỉ báo "đang chờ kết nối cửa hàng" và không cộng gì. Chưa có thư mục `android/`, chưa cài Capacitor, chưa thử trên máy thật.

## 1. Tổng quan game

Thủ thành gieo xúc xắc + hợp nhất quân, co-op cùng một Bot AI, chơi offline.

- 5 chặng, 50 wave, Boss mỗi 5 wave; 14 đơn vị gốc, 4 Thần Thoại, 4 công thức rèn.
- Bot AI 3 kiểu, có lệnh Tích Lũy / Dồn Lực.
- 73 skin, 13 bộ (combo), Tủ Đồ; 18 Thẻ Bài, 12 Bùa; Sổ Tay, Hồ Sơ Boss.
- Cửa Hàng 4 tab (Hằng Ngày · Skin · Vật Phẩm · Gói Ưu Đãi), 56 SKU; Sự Kiện xoay vòng 7 ngày.
- Quỹ Tiền Đồn, Ống Tiết Kiệm, Bàn Quay, Kho Ấn (kho chìa), Vé Mùa, 7 Ngày, Nhiệm Vụ, Sự Kiện tuần.
- 12 ngôn ngữ nạp theo nhu cầu: vi, en, ja, ko, zh-CN, zh-TW, th, id, es, pt, fr, de (không có `ru`).
- Dung lượng build: khoảng **1,24 MB** (`dist/`, 17 file, chưa nén). JS chính ~638 kB (gzip ~212 kB).

## 2. Môi trường và lệnh build

Node ≥ 22.18, Vite 8, TypeScript 7, React 19.

```bash
npm install
npx tsc --noEmit
npm run validate:data
npm test               # 107 test
npm run build:portal   # itch.io, CrazyGames Basic Launch
npm run build:android  # WebView / Capacitor
```

Hai lệnh build ghi chung `dist/`: **chạy đúng lệnh ngay trước khi đóng gói hoặc tải lên**. `base: './'`.

| Thư mục | Nội dung |
|---|---|
| `src/game/` | Luật và kinh tế game, TS thuần (không DOM, React, AudioContext, `Math.random`) |
| `src/adapters/` | `platform.ts` chọn adapter lúc build: `android.ts`, `html5Portal.ts`, `webPreview.ts`; `types.ts`, `lifecycle.ts` |
| `src/audio/` | `engine.ts`, `bgm.ts`, `sfx.ts`, `battleSfx.ts` |
| `src/screens/`, `src/ui/`, `src/components/` | Màn hình, hộp thoại, HUD |
| `src/screens/device.css` | Safe-area, vùng chạm, điện thoại ngang, iPad dọc |

`build:preview` và `npm run dev` **mua giả lập**: tuyệt đối không phát hành bản đó.

## 3. Nhật ký khôi phục Shop và cờ nền tảng

### Nguyên nhân Shop "biến mất" trên Android
Từ commit `47e635e`, giao diện tiền thật chỉ hiện khi có bridge, nên bản `android` chưa nối bridge trông y hệt bản portal. Nay `android` luôn bày đủ; bấm mua / xem QC khi chưa nối thì chỉ báo và không cộng gì.

| Hiện lại / gom lại trên `android` | Commit gốc |
|---|---|
| Đá Phép `gems_*`, Thẻ Tháng, Bỏ QC, Vé Mùa, bộ skin, hộp xác nhận mua | `1d4443f` |
| Quỹ Tiền Đồn, Ống Tiết Kiệm, Vé Quay, gói Chìa, Gói Khởi Đầu, gói cuối tuần, ưu đãi 24h | `5439c87` |
| Thẻ Hoàng Gia, gói mảnh / chìa / đầu tuần, gói Chinh Phục Chặng, ưu đãi ngày | `fe18a18` |
| Tiếp Tế Quảng Cáo, Tăng Tốc Phiên, đập ống bằng QC, Đổi Thành Tựu (trước chỉ có ở bản không bán tiền) | `47e635e`, `fe18a18` |

Sắp xếp lại: nhóm Ống / Vé Quay / Chìa lên **đầu** mục Gói Quà; nút `+` Đá Phép mở mục Tài Nguyên.

**Không khôi phục** (đã được tính năng mới thay thế): rương đếm giờ và tua bằng QC `chest_speedup` (`defbf40`, thay ở `5439c87` bằng Kho Ấn mở tức thì); SKU `keys_3` (thay bằng `key_pack_5/15`); Chìa Khóa Vàng (đổi thành Chìa Ấn); Huy Hiệu (thành Bậc Hội Viên); tab `deals` / `relics` (`fe18a18` đổi thành Nổi Bật / Rương & Chợ).

### `portal` khác `android`

| Mục | `android` | `portal` |
|---|---|---|
| Giá tiền thật | Hiện (giá tham chiếu VND khi chưa nối) | Ẩn hết; gói đổi bằng Đá / Xu |
| Quảng cáo ngoài | Có nút, qua AdMob bridge | Khóa: `PORTAL_ADS = false` trong `html5Portal.ts` |
| Quà nấc 2–3, Tiếp Tế, đập ống Bạc | Xem QC | Miễn phí (giữ giới hạn ngày / điều kiện đầy ống) |
| Tăng tốc phiên | QC hoặc Đá | Chỉ Đá |
| Dùng thử skin | QC (hoặc Đá khi chưa có QC) | Đá |
| Hồi sinh | QC, 1 lần/trận | Miễn phí, 1 lần/trận |
| ×3 Xu cuối trận | Xem QC | Ẩn |
| QC xen kẽ | Có | Không |
| `/api/geo` | Không gọi | Không gọi |

## 4. Sơ đồ kiếm tiền

### Quảng cáo thưởng (Rewarded)
Mọi lần xem đi qua `watchAd()` (`src/ui/purchase.ts`) → `showRewarded()` (`src/adapters/android.ts`). Chỉ trao thưởng khi `ok` và `rewarded` cùng `true`. Người đã mua `no_ads_vip` được nhận ngay.

| Placement | Nơi gọi (file → hàm / thành phần) | Thưởng |
|---|---|---|
| `match_x3_coins` | `screens/BattleScreen.tsx` → `triple()` | ×3 Xu trận |
| `revive_knockback` | `screens/BattleScreen.tsx` → `revive()` | Đẩy lùi và đóng băng quái |
| `supply_gems` | `tabs/ShopFree.tsx` → `AdSupply`; `tabs/ShopFeatured.tsx` → `DailyGift` nấc 2 | +50 Đá (3/ngày); nấc 2: +15 Đá |
| `supply_coins` | `tabs/ShopFree.tsx` → `AdSupply` | +200 Xu (3/ngày) |
| `supply_key` | `AdSupply`; `DailyGift` nấc 3 | +1 Chìa Ngọc (2/ngày); nấc 3: +1 Chìa Ngọc |
| `speed_boost` | `tabs/ShopFree.tsx` → `SpeedBoost` | ×2 / ×3 trong 20 phút |
| `skin_trial` | `screens/LobbyScreen.tsx` → `skinActions.onTrial` | Dùng thử skin 1 trận |
| `break_piggy` | `LobbyScreen.tsx` → `onAdBreak` (`ui/VaultModal.tsx`) | Đập ống Bạc (phải đầy) |
| `daily_double` | `tabs/DailyDeals.tsx` → `doubleFreeDeal()` | ×2 ô miễn phí của Ưu Đãi Hôm Nay (1 lần/ngày) |
| `event_double` | `LobbyScreen.tsx` → `onDouble` (`ui/EventModal.tsx`) → `doubleMission()` | ×2 Mảnh Skin của một mốc đã nhận (1 lần/mốc/ngày) |

Khai báo trong `types.ts` nhưng chưa dùng: `revive`, `double_reward`, `free_summon`.

### Quảng cáo xen kẽ (Interstitial)

| Placement | Nơi gọi | Điều kiện |
|---|---|---|
| `between_matches` | `BattleScreen.tsx` → `afterMatch()` → `betweenMatches()` (`ui/purchase.ts`) → `showInterstitial()` | Chỉ khi rời màn Thắng / Thua; cách nhau ≥ 180 giây (`INTERSTITIAL_COOLDOWN_MS`), 3 phút đầu sau khi mở app không hiện; người Bỏ QC không thấy |

### IAP (Google Play Billing)
Luồng: nút mua → `ui/PurchaseModal.tsx` → `confirmPurchase()` (`screens/LobbyScreen.tsx`) → `purchase(sku)` (`android.ts`) → `applyPaid()` (`ui/purchase.ts`) → `applyPurchase()` (`game/shop.ts`). Khôi phục: Cài Đặt → `restore()` (`App.tsx`) → `restorePurchases()` → `applyRestore()`.

Bảng giá chuẩn: `PRODUCTS` trong `src/game/shop.ts`; nội dung từng gói: `BUILD_STORE.md`. Giá VND dưới đây là giá tham chiếu, giá thật đặt trên Play Console.

| SKU (giá, đơn vị nghìn đồng) | Loại đề xuất trên Play | Nơi bán |
|---|---|---|
| `no_ads_vip` (119) — **Gỡ QC** | Non-consumable | Đặc Quyền |
| `lifetime_charter` (249), `dice_pass` (199), `dice_pass_plus` (299) | Non-consumable | Đặc Quyền, Vé Mùa |
| `weekly_pass` (29), `monthly_vip` (79) | Consumable (game tự đếm hạn) ¹ | Đặc Quyền |
| `gems_xs` (12), `gems_s` (22), `gems_m` (59), `gems_l` (119), `gems_xl` (249), `gems_xxl` (499) — **Đá Phép** | Consumable | Tài Nguyên |
| `starter_1` (19), `starter_2` (49), `starter_3` (99) — **Tân thủ** | Non-consumable | Nổi Bật |
| `wave_fund` (99) — **Quỹ** | Non-consumable | Hộp Quỹ |
| `piggy_silver` (29), `piggy_royal` (69) — **Ống Tiết Kiệm** | Consumable | Kho Tiền Đồn, Gói Quà |
| `wheel_pack_10` (49), `wheel_pack_30` (119), `relic_bundle` (79), `key_pack_5` (39), `key_pack_15` (99) | Consumable | Gói Quà |
| `legend_choice_pack` (129), `pack_shards_basic` (29), `pack_epic_boost` (69), `pack_mythic_forge` (149), `pack_keys_5` (39), `pack_keys_royal_3` (79), `monday_supply` (49), `weekend_dice_bundle` (89) | Consumable | Gói Quà |
| `flash_wave15` (19), `flash_mythic` (49), `flash_piggy` (39), `flash_weekend` (29) | Consumable | Nổi Bật (24 giờ) |
| `deal_shards` (19), `deal_supply` (19), `deal_skin` (25) ² | Consumable | Gói Quà (Ưu Đãi Nhanh 24h) |
| `milestone_act_1` (29), `_2` (49), `_3` (69), `_4` (99), `_5` (149) | Non-consumable | Gói Quà |
| `bundle_brass` (69), `_frost` (89), `_sky` (99), `_astral` (119), `_royal` (149), `_sakura` (99), `_forge` (129), `_galaxy` (139), `_lantern` (119), `_detective` (99), `_sun_temple` (139), `_silver_thunder` (129), `_windsong` (99) | Non-consumable | Tủ Skin, Tủ Đồ |

¹ Bridge chưa có cách trả ngày hết hạn đăng ký; nếu muốn dùng Subscription phải viết thêm.
² Một SKU nhưng nội dung đổi theo ngày, dễ vướng chính sách: nên tách SKU cố định hoặc bỏ.

### Hợp đồng bridge
Gán `window.AndroidBridge` trước khi app render:

```ts
interface AndroidBridge {
  purchase(sku: string): Promise<{ ok: boolean }>;
  restorePurchases(): Promise<string[]>;
  getProductPrice(sku: string): { label: string; currency?: string } | null; // đồng bộ, từ cache ProductDetails
  showRewarded(placement: string): Promise<{ rewarded: boolean }>;
  showInterstitial(placement: string): Promise<void>;
}
```

Adapter còn có `isAdsAvailable()`, `isBillingAvailable()`, `onAppPause/onAppResume`, `onBackButton()`.

**Bắt buộc trước khi cộng đồ:** chỉ trả `ok: true` sau khi giao dịch ở trạng thái đã thanh toán (không phải pending), đã **xác thực receipt / purchase token** (nên xác thực ở server bằng Google Play Developer API), rồi mới acknowledge (non-consumable) hoặc consume (consumable). Quảng cáo thưởng chỉ trả `rewarded: true` từ callback nhận thưởng của SDK.

### Cửa Hàng, sự kiện ngày và skin sự kiện (schema 10)
Cửa Hàng có 4 tab: **Hằng Ngày** (`featured`) · **Skin** (`skins`) · **Vật Phẩm** (`market`, `currency`) · **Gói Ưu Đãi** (`packs`, `perks`). Bảng "Nơi bán" ở trên ghi theo mục con. Không thêm SKU IAP mới.

- **Ưu Đãi Hôm Nay** (`src/meta/daily.ts` → `dealsFor`): 4 ô đổi theo ngày, mua bằng Đá / Xu, 1 ô miễn phí. Không có tiền thật.
- **Sự kiện 7 ngày** (`THEMES`): T2 Xúc Xắc May Mắn · T3 Hợp Thể · T4 Săn Boss · T5 Mỏ Vàng · T6 Lò Rèn · T7 Thử Thách Bot · CN Lễ Hội. Mỗi ngày 1 chủ đề, 4 mốc, thưởng Mảnh Skin kèm Xu / Đá / Chìa. Thưởng tuần của trận sự kiện (`EVENT_GOALS`) giữ nguyên.
- **Skin sự kiện** (chỉ đổi bằng Mảnh Skin, thuần ngoại hình): `fx_clover` (90), `dice_clover` (130), `frame_festival` (180), `pip_festival` (320).

> **Lịch sự kiện và ưu đãi ngày đang chạy theo đồng hồ thiết bị (`YYYY-MM-DD`).** Vặn lùi giờ không nhận lại được, nhưng vặn tới vẫn mở được ngày sau. Khi lên CH Play, đội dev bên Dượng nên lấy giờ server để đối chiếu, chống chỉnh giờ máy.

## 5. Dữ liệu lưu và âm thanh

Chỉ có **một** key `localStorage`: `dice-outpost/save` (JSON, schema 10, `src/storage.ts`; save schema cũ tự thêm trường mới, không mất gì).

| Nhóm | Trường chính |
|---|---|
| Tiến trình, kỷ lục | `bestWave`, `totalClears`, `winStreak`, `bestStreak`, `claimedStageMilestones`, `lastMatchSummary`, `seenIntro`, `seenCoopTip` |
| Ví | `coins`, `gems`, `keys`, `spins`, `luck`, `piggy` |
| Thẻ, Bùa | `cardLevels`, `cardShards`, `relicLevels`, `relicShards`, `equippedRelics` |
| Skin | `skins`, `equippedDiceSkin`, `equippedBoardSkin`, `equippedMascotSkin`, `equippedFxSkin`, `equippedFrameSkin`, `equippedMythicSkin`, `trialSkin` |
| Mua và đặc quyền | `purchases`, `weeklyUntil`, `monthlyUntil`, `claims`, `passXp`, `passClaimed`, `fundClaimed`, `perkPoints`, `boost`, `supply`, `flash` |
| Cài đặt | `settings.sound` (SFX), `settings.music` (BGM), `settings.muted` (nút loa), `settings.speed`, `settings.reducedMotion`, `settings.vibration`, `settings.languageOverride` |
| Sự kiện ngày | `skinShards`, `eventDay` (tiến độ / đã nhận theo ngày), `dealDay` |
| Khác | `selectedAiProfile`, `quests`, `loginStreak`, `dailyGiftDay` |

Link thử (`?demoBoard`, `?shopTab`, `?vipDemo`…) không bao giờ ghi save.

**Âm thanh:** 100% tổng hợp bằng Web Audio API, 0 file nhạc / tiếng. Tự tạm ngưng khi `visibilitychange`, `pagehide`, app vào nền hoặc đang chạy quảng cáo; quay lại giữ đúng cài đặt cũ. Cài Đặt có 2 công tắc SFX / BGM riêng, thanh trên có nút loa tổng. Chưa được nghe duyệt trên điện thoại.

## 6. Gợi ý đóng gói bằng Capacitor

> Đội dev phải đối chiếu **phiên bản mới nhất** của Capacitor, Gradle / Android Gradle Plugin, Target API Level, Google Mobile Ads (AdMob) SDK và Play Billing Library theo tài liệu chính thức của Google Play trước khi build release. Tài liệu này cố ý không ghi số phiên bản.

```bash
npm install @capacitor/core @capacitor/app
npm install -D @capacitor/cli
npx cap init "Dice Outpost" <mã-gói-của-công-ty> --web-dir dist
npm install @capacitor/android && npx cap add android
npm run build:android && npx cap sync android
npx cap open android   # build AAB đã ký
```

Việc còn phải làm:
1. Viết plugin (hoặc chọn plugin) AdMob và Billing, bọc thành `window.AndroidBridge` trong `src/main.tsx`.
2. Back cứng: có `@capacitor/app` thì adapter tự nghe `backButton` (đóng hộp thoại → tạm dừng trận / tiếp tục → về tab Trạm Gác → thoát). WebView thuần thì gọi `window.__outpostBack()` trong `onBackPressed`.
3. Kiểm `env(safe-area-inset-*)` có giá trị thật trong WebView (edge-to-edge).
4. Icon, splash, ký khóa (`*.keystore`, `*.jks` đã nằm trong `.gitignore`).
5. Mã App ID / Ad Unit ID của AdMob và SKU trên Play Console.

## 7. Checklist CH Play và giới hạn đã biết

**Thử trên máy thật**
- [ ] Điện thoại tai thỏ / Dynamic Island, dọc và ngang; máy ~360 px rộng; iPad / tablet dọc và ngang.
- [ ] Nút Back cứng ở sảnh, trong hộp thoại, trong trận.
- [ ] Ẩn app rồi mở lại: nhạc dừng / chạy đúng, trận đang tạm dừng.
- [ ] Đổi ngôn ngữ máy `vi` / `en` / `ru` (phải ra `en`).
- [ ] Kéo thả quân chính xác; khung hình ổn trên máy tầm trung.
- [ ] Mua, hủy, mất mạng giữa chừng, khôi phục; xem và bỏ dở quảng cáo.

**Pháp lý và cửa hàng**
- [ ] Privacy Policy (có URL), form Data Safety (AdMob thu thập định danh quảng cáo), đồng ý quảng cáo (UMP) cho EEA / UK.
- [ ] Phân loại độ tuổi; khai báo có quảng cáo và mua trong app.
- [ ] Bàn Quay, rương Đá và Vé Quay bán bằng tiền là phần thưởng ngẫu nhiên: game đã hiện tỷ lệ, cần rà luật từng nước.
- [ ] Nhãn "giá trị ×3 / ×4 / ×5" là số tự đặt, nên đối chiếu hoặc bỏ.
- [ ] Bản quyền: hình và âm thanh do mã dự án tự vẽ / tổng hợp; font dùng của hệ thống. Bên phát hành tự rà tên game và nhãn hiệu.

**Chưa có**
- SDK native thật, dự án `android/`.
- Xác thực receipt, backend chống sửa save (người chơi sửa được `localStorage`, đổi giờ máy để lách ưu đãi theo ngày).
- Tài khoản / lưu đám mây: gỡ app hoặc xóa dữ liệu là mất tiến trình; chỉ gói non-consumable khôi phục được.
- Xử lý giao dịch pending hoặc hoàn tất lúc app đã đóng: consumable đã trả tiền mà chưa giao phải do bridge giữ lại và giao bù.
- Crash reporting, analytics.

**Lưu ý giao diện**
- Điện thoại ngang: màn Thắng / Thua phải cuộn để thấy hết nút.
- Điện thoại ngang: màn mở đầu và splash vẫn là cột hẹp ở giữa.
- Nút trên bản chuột (desktop) giữ cỡ nhỏ hơn 44 px; mức tối thiểu chỉ áp cho màn cảm ứng.

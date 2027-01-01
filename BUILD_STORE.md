# Dice Outpost — đăng ký sản phẩm trên cửa hàng

Chỉ bản `preview` giả lập mua hàng; `portal` không bán, `android` bày hàng và chờ bridge (xem `PLATFORM_MODES.md`).
Nguồn chuẩn của bảng giá là `PRODUCTS` trong `src/game/shop.ts`; danh sách SKU của adapter ở `src/adapters/webPreview.ts` (`npm test` kiểm hai bên khớp nhau).

## 56 SKU

| SKU | Tên | Giá | Loại | Nhãn | Nội dung |
|---|---|---|---|---|---|
| `weekly_pass` | Thẻ Tuần Tiếp Tế | 29.000đ | Đăng ký có hạn | ×4 | 100 Đá, 7 ngày: +30 Đá, 1 Vé/ngày, +10% Xu |
| `monthly_vip` | Thẻ Tháng Trạm Gác | 79.000đ | Đăng ký có hạn | ×5 | 300 Đá, 30 ngày: +60 Đá, 1 Chìa Đá/ngày, ×3, +20% Xu, bảo hiểm, Pip Hoàng Đế |
| `no_ads_vip` | Bỏ QC & Tốc ×2 | 119.000đ | Mua 1 lần (non-consumable) |  | Bỏ QC, ×2, +40 Đá/ngày, làm mới Chợ −20% |
| `lifetime_charter` | Thẻ Hoàng Gia Vĩnh Viễn | 249.000đ | Mua 1 lần (non-consumable) | ×5 | 800 Đá, +2 Vé/ngày, ×3, Chợ −15%, dùng thử skin 1 lần/ngày, khung Hoàng Kim |
| `dice_pass` | Vé Mùa Đồng Hồ | 199.000đ | Mua 1 lần (non-consumable) | ×4 | 30 mốc, nhánh Vàng |
| `dice_pass_plus` | Vé Mùa Cao Cấp | 299.000đ | Mua 1 lần (non-consumable) | ×4 | Vé Mùa + 10 mốc + khung Mùa |
| `starter_1` | Gói Khởi Đầu 1 | 19.000đ | Mua 1 lần (non-consumable) | ×3 | 150 Đá, 1500 Xu, 3 Vé Quay, 2 Chìa Đá |
| `starter_2` | Gói Khởi Đầu 2 | 49.000đ | Mua 1 lần (non-consumable) | ×4 | 400 Đá, 4000 Xu, 6 Vé Quay, 2 Chìa Ngọc |
| `starter_3` | Gói Khởi Đầu 3 | 99.000đ | Mua 1 lần (non-consumable) | ×5 | 900 Đá, 9000 Xu, 10 Vé Quay, 2 Chìa Hoàng Gia, 4 mảnh Bùa epic |
| `wave_fund` | Quỹ Tiền Đồn | 99.000đ | Mua 1 lần (non-consumable) | ×5 | Nhánh Hoàng Gia của Quỹ Tiền Đồn |
| `piggy_silver` | Đập Ống Bạc | 29.000đ | Tiêu hao (consumable) | ×3 | Ruột ống ×1 (cần đầy ống) |
| `piggy_royal` | Đập Ống Hoàng Gia | 69.000đ | Tiêu hao (consumable) | ×4 | Ruột ống ×2.5 + 3 mảnh Bùa Sử Thi + 1 Chìa Hoàng Gia (cần đầy ống) |
| `wheel_pack_10` | Vé Quay Vận Mệnh ×10 | 49.000đ | Tiêu hao (consumable) | ×3 | 10 Vé Quay |
| `wheel_pack_30` | Vé Quay Vận Mệnh ×30 | 119.000đ | Tiêu hao (consumable) | ×4 | 30 Vé Quay |
| `relic_bundle` | Gói Rương Bùa Cổ Vật | 79.000đ | Tiêu hao (consumable) | ×3 | 1000 Xu, 4 mảnh Bùa epic |
| `legend_choice_pack` | Gói Huyền Thoại Tự Chọn | 129.000đ | Tiêu hao (consumable) | ×3 | 10 mảnh của 1/3 Huyền Thoại tự chọn, 200 Đá |
| `key_pack_5` | Gói Chìa Ấn ×5 | 39.000đ | Tiêu hao (consumable) | ×3 | 2 Chìa Đá, 2 Chìa Ngọc, 1 Chìa Hoàng Gia |
| `key_pack_15` | Gói Chìa Ấn ×15 | 99.000đ | Tiêu hao (consumable) | ×4 | 6 Chìa Đá, 6 Chìa Ngọc, 3 Chìa Hoàng Gia |
| `weekend_dice_bundle` | Combo Cuối Tuần | 89.000đ | Tiêu hao (consumable) | ×4 | 300 Đá, 8 Vé Quay, 2 Chìa Ngọc, 1500 Xu, 300 điểm Vé Mùa |
| `flash_wave15` | Gói Vượt Wave 15 | 19.000đ | Tiêu hao (consumable) | ×5 | 100 Đá, 8 Vé Quay |
| `flash_mythic` | Gói Rèn Thần | 49.000đ | Tiêu hao (consumable) | ×4 | 200 Đá, 2 Chìa Ngọc, 1 Chìa Hoàng Gia |
| `flash_piggy` | Gói Đầy Ống | 39.000đ | Tiêu hao (consumable) | ×3 | 400 Đá, 5 Vé Quay |
| `flash_weekend` | Cuối Tuần Xúc Xắc | 29.000đ | Tiêu hao (consumable) | ×4 | 150 Đá, 6 Vé Quay, 2 Chìa Đá |
| `gems_s` | Túi Đá Phép | 22.000đ | Tiêu hao (consumable) |  | 120 Đá |
| `gems_m` | Hộp Đá Phép | 59.000đ | Tiêu hao (consumable) |  | 360 Đá |
| `gems_l` | Rương Đá Phép | 119.000đ | Tiêu hao (consumable) |  | 800 Đá |
| `gems_xl` | Kho Đá Phép | 249.000đ | Tiêu hao (consumable) |  | 1800 Đá |
| `bundle_brass` | Bộ Xưởng Đồng Cổ | 69.000đ | Mua 1 lần (non-consumable) |  | Bộ 3 skin |
| `bundle_frost` | Bộ Pha Lê Băng Lam | 89.000đ | Mua 1 lần (non-consumable) |  | Bộ 3 skin |
| `bundle_sky` | Bộ Phi Công Bầu Trời | 99.000đ | Mua 1 lần (non-consumable) |  | Bộ 3 skin |
| `bundle_astral` | Bộ Đài Thiên Văn | 119.000đ | Mua 1 lần (non-consumable) |  | Bộ 4 skin |
| `bundle_royal` | Bộ Hoàng Gia Xúc Xắc | 149.000đ | Mua 1 lần (non-consumable) |  | Bộ 3 skin + 3 Chìa Ngọc |
| `bundle_sakura` | Bộ Hoa Anh Đào | 99.000đ | Mua 1 lần (non-consumable) |  | Bộ 4 skin |
| `bundle_forge` | Bộ Lò Rèn Hỏa Diệm | 129.000đ | Mua 1 lần (non-consumable) |  | Bộ 4 skin + 1 Chìa Ngọc |
| `bundle_galaxy` | Bộ Ngân Hà Bão Tố | 139.000đ | Mua 1 lần (non-consumable) |  | Bộ 4 skin + 2 Chìa Ngọc |
| `bundle_lantern` | Bộ Đèn Lồng Đêm Hội | 119.000đ | Mua 1 lần (non-consumable) |  | Bộ 4 skin + 1 Chìa Ngọc |
| `bundle_detective` | Bộ Thám Tử Sa Thạch | 99.000đ | Mua 1 lần (non-consumable) |  | Bộ 4 skin |
| `pack_shards_basic` | Gói Mảnh Khởi Động | 29.000đ | Tiêu hao | ×3 | 30 mảnh Thường/Hiếm, 600 Xu |
| `pack_epic_boost` | Gói Sử Thi Tăng Tốc | 69.000đ | Tiêu hao | ×3 | 12 mảnh Sử Thi, 150 Đá |
| `pack_mythic_forge` | Gói Rèn Thần Thoại | 149.000đ | Tiêu hao | ×4 | Mảnh 3 nguyên liệu của 1/4 công thức, 100 Đá |
| `pack_keys_5` | Gói Chìa Đá ×5 | 39.000đ | Tiêu hao | ×3 | 5 Chìa Đá |
| `pack_keys_royal_3` | Gói Chìa Hoàng Gia ×3 | 79.000đ | Tiêu hao | ×3 | 3 Chìa Hoàng Gia |
| `monday_supply` | Gói Đầu Tuần | 49.000đ | Tiêu hao, 1/tuần | ×4 | 150 Đá, 800 Xu, 2 Chìa Đá, 1 Chìa Ngọc |
| `milestone_act_1` | Chinh Phục Chặng 1 (Wave 10) | 29.000đ | Mua 1 lần | ×4 | 250 Đá, 2000 Xu, 2 Chìa Đá |
| `milestone_act_2` | Chinh Phục Chặng 2 (Wave 20) | 49.000đ | Mua 1 lần | ×4 | 450 Đá, 3500 Xu, 2 Chìa Ngọc |
| `milestone_act_3` | Chinh Phục Chặng 3 (Wave 30) | 69.000đ | Mua 1 lần | ×4 | 700 Đá, 5000 Xu, 3 Chìa Ngọc |
| `milestone_act_4` | Chinh Phục Chặng 4 (Wave 40) | 99.000đ | Mua 1 lần | ×5 | 1100 Đá, 8000 Xu, 2 Chìa Hoàng Gia |
| `milestone_act_5` | Chinh Phục Chặng 5 (Wave 50) | 149.000đ | Mua 1 lần | ×5 | 1800 Đá, 12000 Xu, 4 Chìa Hoàng Gia |
| `deal_shards` | Mảnh Hiếm Nhanh | 19.000đ | Tiêu hao, 1/ngày | ×3 | 15 mảnh Hiếm hoặc 8 mảnh Sử Thi |
| `deal_supply` | Chìa Nhanh | 19.000đ | Tiêu hao, 1/ngày | ×3 | 60 Đá, 500 Xu, 1 Chìa Ngọc |
| `deal_skin` | Skin Giảm Giá | 25.000đ | Xem lưu ý | | Skin lẻ của ngày |
| `gems_xs` | Nhúm Đá Phép | 12.000đ | Tiêu hao | | 60 Đá |
| `gems_xxl` | Núi Đá Phép | 499.000đ | Tiêu hao | | 4000 Đá |
| `bundle_sun_temple` | Bộ Đền Mặt Trời | 139.000đ | Mua 1 lần | | 3 skin + 2 Chìa Ngọc |
| `bundle_silver_thunder` | Bộ Thần Sấm Bạch Ngân | 129.000đ | Mua 1 lần | | 3 skin + 1 Chìa Ngọc |
| `bundle_windsong` | Bộ Khúc Hát Gió | 99.000đ | Mua 1 lần | | 3 skin |

## Cần làm trước khi bán thật

- Gắn bridge vào `src/adapters/android.ts`; hàng chỉ được giao qua `src/ui/purchase.ts` sau khi cửa hàng xác nhận.
- `restorePurchases` phải trả lại các gói mua 1 lần và đăng ký còn hạn.
- Giá bộ skin đang giảm theo số món đã sở hữu; cửa hàng thật cần SKU giá cố định.
- `flash_*` (24 giờ), `piggy_*` (cần đầy ống) và `weekend_dice_bundle` (Thứ Sáu–Chủ Nhật, 1 lần/tuần) được khóa bằng đồng hồ máy ở client.
- Bàn Quay và rương Đá là phần thưởng ngẫu nhiên: game đã hiện tỷ lệ; kiểm thêm quy định loot box ở từng thị trường (Gói Vé Quay bán bằng tiền thật).
- `nhãn ×3/×4/×5` là con số marketing tự đặt, nên đối chiếu lại trước khi công bố.
- `deal_shards` / `deal_skin` đổi ruột theo ngày, một SKU: cửa hàng thật cần SKU cố định hoặc bỏ 2 gói này (skin không được là consumable).

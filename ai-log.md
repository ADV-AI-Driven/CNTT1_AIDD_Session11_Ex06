# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | `Viết test cho ba tiêu chí trong docs/criteria.md vào tests/cancel-started.test.js rồi dừng, chưa sửa code.` | Tạo `tests/cancel-started.test.js` với 4 test (1 tương lai, 1 hôm qua, 1 đã bắt đầu hôm nay `00:00`, 1 hủy chuỗi `following`). | Chạy `npm test`: `9/12` qua, `3` đỏ đúng mong đợi. Commit riêng `91b6c31`. |
| 2 | `Sửa server/index.js để pass toàn bộ test theo quy tắc chỉ hủy lịch chưa bắt đầu, không sửa tệp test.` | Thêm kiểm `hasStarted` so theo giờ máy chủ cho cả `single` và `following`. | Chạy `npm test`: `11/12` qua; Test 12 trượt vì fixture `weekAgo` (`09:00` hôm nay `< 12:30`). Sửa fixture thành `sixDaysAgo` (`a6b86e6`), `12/12` qua. |
| 3 | `Dọn phần vừa thêm trong server/index.js, không đổi hành vi, chạy lại npm test.` | Tách `hasBookingStarted` ra module scope và bọc transaction cho hủy nhiều buổi (`following`). | Chạy `npm test` (`12/12` qua) và `npm run build` thành công. Commit `e0356e7`. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 8, pass 8, fail 0` | không | `7469b44` |
| Đỏ | `npm test` | `tests 12, pass 9, fail 3` | `200 !== 409` (2 test), `[7, 8, 9]` thay vì `[8, 9]` | `91b6c31` |
| Xanh | `npm test` | `tests 12, pass 12, fail 0` | không (sau khi sửa fixture `a6b86e6`) | `97068b9`, `a6b86e6` |
| Dọn | `npm test` | `tests 12, pass 12, fail 0` | không | `e0356e7` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Đặt lịch chuỗi bắt đầu `-7` ngày lúc `09:00` khi chạy test lúc `12:30` | Đỏ (`[9]` thay vì `[8, 9]`) | Xác nhận server đúng (buổi thứ 2 đã bắt đầu lúc `09:00` hôm nay), sửa fixture thành `-6` ngày để ổn định mọi giờ. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Lúc viết test cho chuỗi `following`, mốc `-7` ngày lúc `09:00` phụ thuộc giờ chạy trong ngày (nếu chạy sau `09:00` thì buổi thứ 2 đã bắt đầu).
- Phát hiện bằng cách nào: Khi chạy `npm test` ở pha Xanh lúc `12:30`, test 12 báo `actual [9]` thay vì `[8, 9]`.
- Đã xử lý và kiểm lại ra sao: Đổi thành `addLocalDays(-6)` trong `tests/cancel-started.test.js` (`a6b86e6`) để buổi 2 luôn ở ngày mai, buổi 3 luôn sau 8 ngày; chạy lại `npm test` đạt `12/12`.

## 5. Giải thích bằng lời của mình

- Test nào canh quy tắc, nó gửi gì và mong gì? Ba test mới trong `tests/cancel-started.test.js` gửi `PATCH /api/bookings/:id/cancel` cho lịch tương lai (mong `200`, `cancelled`), lịch hôm qua và lịch `00:00` hôm nay (mong `409`, giữ `booked`), và chuỗi `following` đi qua hiện tại (mong chỉ hủy 2 buổi tương lai).
- Bộ test còn chưa canh điều gì? Chưa canh trường hợp tất cả các buổi trong chuỗi đều đã bắt đầu (trả `409`), chưa kiểm tra trực tiếp định dạng giờ ngay sát mốc phút hiện tại, và chưa có test giao diện E2E cho vị trí hiển thị lỗi trên modal.

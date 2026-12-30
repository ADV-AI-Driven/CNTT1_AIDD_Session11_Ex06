# Báo cáo Bài 06: Hủy được cả cuộc họp đã diễn ra (Red → Green → Refactor)

## 1. Kết quả các pha TDD

| Pha | Commit | Lệnh | Kết quả (`tests / pass / fail`) | Ghi chú |
|---|---|---|---|---|
| Trước khi làm | `7469b44` | `npm test` | `8 / 8 / 0` | 8 test cơ bản đều qua |
| Đỏ (Red) | `91b6c31` | `npm test` | `12 / 9 / 3` | Chỉ commit riêng `tests/cancel-started.test.js` |
| Xanh (Green) | `97068b9` | `npm test` | `12 / 11 / 1` | Server chặn đúng; phát hiện fixture Test 12 đặt `weekAgo` tại `09:00` khiến buổi thứ 2 rơi vào `09:00` hôm nay (`< 12:30`) |
| Sửa fixture test | `a6b86e6` | `npm test` | `12 / 12 / 0` | Đổi `weekAgo (-7)` thành `sixDaysAgo (-6)` để 2 buổi sau chắc chắn ở tương lai |
| Dọn (Refactor) | `e0356e7` | `npm test` | `12 / 12 / 0` | Tách `hasBookingStarted` ra module scope và bọc cập nhật batch trong transaction `BEGIN`/`COMMIT`/`ROLLBACK` |

## 2. Giải thích pha Đỏ

- **Test qua ngay (`hủy lịch trong tương lai thì được`):** qua ngay (`200`, `cancelled`) vì mã cũ vốn cho phép hủy **mọi** lịch có trạng thái `'booked'`, kể cả tương lai.
- **Test trượt 1 (`hủy lịch ngày hôm qua bị từ chối 409`):** nhận `200` thay vì `409` do server chưa kiểm tra thời gian bắt đầu.
- **Test trượt 2 (`hủy lịch đã bắt đầu trong ngày hôm nay bị từ chối 409`):** nhận `200` thay vì `409` với lịch `00:00–00:30` hôm nay.
- **Test trượt 3 (`hủy các buổi còn lại chỉ hủy những buổi chưa bắt đầu`):** trả về `[7, 8, 9]` thay vì `[8, 9]` vì truy vấn cũ chỉ lọc `date >= existing.date` mà không kiểm tra giờ bắt đầu so với hiện tại.

## 3. Kiểm chứng trên giao diện web

- Seed hai lịch trên DB tạm (ngày chạy `30/12/2026`): `Họp hôm qua` (`29/12/2026 · 09:00–10:00`) và `Họp ngày mai` (`31/12/2026 · 14:00–15:00`).
- Bấm hủy `Họp hôm qua` → server trả `409`, giao diện báo `"Không thể hủy lịch đã bắt đầu hoặc đã qua"`, lịch vẫn giữ `Đã đặt` (`evidence/02-cancel-yesterday-rejected.png`).
- Bấm hủy `Họp ngày mai` → server trả `200`, thẻ chuyển thành `Đã hủy` và ẩn nút `Hủy lịch` (`evidence/03-cancel-tomorrow-success.png`).
- **Ghi nhận UX nhỏ:** Khi API trả `409`, thông báo lỗi hiện phía sau backdrop modal trước khi người dùng bấm `Quay lại`. Có thể đóng modal khi gặp lỗi hoặc hiển thị lỗi ngay bên trong modal ở bản nâng cấp sau.

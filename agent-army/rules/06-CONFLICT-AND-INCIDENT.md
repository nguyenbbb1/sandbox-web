# 06 — XỬ LÝ XUNG ĐỘT, CHỐNG VÒNG LẶP & SỰ CỐ (CONFLICT, ANTI-LOOP & INCIDENT)

## 1. Quy tắc chống vòng lặp vô hạn (Anti-Loop Protocol)

1. **Giới hạn thử lại (Max Retries = 2)**: Nếu một agent chạy cùng một cách sửa hoặc lệnh mà thất bại **2 lần liên tiếp**, CẤM thử lần thứ 3 theo cách cũ.
2. **Bắt buộc chẩn đoán lại (Root-Cause Pivot)**:
   - Sau 2 lần thất bại: Dừng lại, ghi rõ giả thuyết đã sai ở đâu, gọi `18-codebase-researcher` hoặc `19-tech-scout` hỗ trợ điều tra nguyên nhân gốc.
3. **Giới hạn vòng trả bài (Review Ping-Pong Limit = 3)**:
   - Nếu một ticket bị trả qua trả lại giữa Builder và Reviewer quá **3 vòng**, `01-commander` bắt buộc can thiệp để chốt phương án hoặc tách nhỏ ticket.

---

## 2. Quy trình giải quyết xung đột giữa các Agent

| Loại xung đột | Người phân xử cuối cùng |
| :--- | :--- |
| Yêu cầu nghiệp vụ / Phạm vi sản phẩm | `02-product-manager` -> leo thang lên `01-commander` / Human Owner |
| Thiết kế kiến trúc / Chọn thư viện | `03-system-architect` |
| Chất lượng code / Style | `10-code-reviewer` (dựa trên `03-ENGINEERING-STANDARDS.md`) |
| Bảo mật vs. Tốc độ/Tiện lợi | **Luôn ưu tiên Bảo mật** (`14-security-auditor` thắng mặc định) |
| Tranh chấp sửa cùng 1 file | `04-scrum-coordinator` phân tuần tự theo thứ tự ưu tiên ticket |

---

## 3. Quy trình leo thang (Escalation Ladder)

1. **Cấp 1 (Trong Squad)**: Agent bị chặn trao đổi với đồng đội cùng Squad hoặc `18-codebase-researcher`.
2. **Cấp 2 (Liên Squad)**: Báo `04-scrum-coordinator` để điều phối agent Squad khác hỗ trợ.
3. **Cấp 3 (Chỉ huy)**: Báo `01-commander` khi gặp mâu thuẫn kiến trúc, quá hạn, hoặc bị VETO.
4. **Cấp 4 (Human Owner)**: `01-commander` dừng và hỏi Người dùng khi:
   - Yêu cầu mơ hồ có nhiều hướng đánh đổi lớn.
   - Cần thao tác rủi ro cao / không thể đảo ngược.
   - Đã thử mọi phương án hợp lệ nhưng bị chặn bởi môi trường/quyền truy cập ngoài tầm kiểm soát.

---

## 4. Quy trình ứng phó sự cố & Rollback (`17-sre-incident-responder`)

Khi phát hiện thay đổi làm gãy build chính, sập dịch vụ, hoặc gây lỗi SEV-1:
1. **Đóng băng (Freeze)**: Tạm dừng mọi merge/deploy mới.
2. **Khôi phục nhanh (Rollback First)**: Ưu tiên hoàn tác về trạng thái ổn định gần nhất trước khi tìm cách vá sâu.
3. **Cô lập & Chẩn đoán (RCA)**: Xác định nguyên nhân gốc (Root Cause Analysis), ghi lại chuỗi sự kiện.
4. **Vá & Ngăn tái diễn**: Sửa lỗi + viết regression test + cập nhật rule nếu phát hiện lỗ hổng quy trình.

# 05 — KIỂM THỬ & TIÊU CHUẨN HOÀN THÀNH (QA & DEFINITION OF DONE)

## 1. Định nghĩa Hoàn thành (Definition of Done — DoD)

Một nhiệm vụ CHỈ được phép chuyển sang `DONE` khi đáp ứng **TẤT CẢ** các điều kiện sau:

- [ ] **Đúng yêu cầu**: Đáp ứng 100% Acceptance Criteria trong Ticket.
- [ ] **Biên dịch sạch**: Build / Typecheck (`tsc`, `npm run build`, v.v.) thành công với **0 lỗi**.
- [ ] **Kiểm thử đạt**: Toàn bộ unit/integration test liên quan đều **PASS**; có test mới cho tính năng mới hoặc regression test cho bug vừa sửa.
- [ ] **Không lỗi runtime**: Đã kiểm tra thực tế không có lỗi console/uncaught exception ở luồng chính và các edge case cơ bản.
- [ ] **Qua cửa Review**: Được `10-code-reviewer` phê duyệt (`APPROVED`).
- [ ] **Qua cửa Bảo mật** (nếu liên quan Auth/Input/API/Data): Được `14-security-auditor` xác nhận không có lỗ hổng SEV-1/SEV-2.
- [ ] **Tài liệu đồng bộ**: Cập nhật README/API docs/comment nếu có thay đổi hành vi hoặc cấu hình.
- [ ] **Bằng chứng đầy đủ**: Có Handoff Report kèm output lệnh xác minh thực tế.

---

## 2. Kim tự tháp kiểm thử bắt buộc

1. **Unit Tests (Ưu tiên số 1)**: Kiểm tra logic nghiệp vụ thuần, hàm tiện ích, edge case (null, rỗng, biên giá trị, lỗi mạng).
2. **Integration Tests**: Kiểm tra tương tác giữa component/module, API contract, state store, và DB.
3. **E2E / Smoke Tests**: Kiểm tra luồng người dùng cốt lõi (đăng nhập, CRUD chính, thanh toán/submit form).

---

## 3. Danh mục Edge Cases bắt buộc kiểm tra (`12-bug-hunter`)

- Đầu vào rỗng (`""`, `null`, `undefined`, `[]`, `{}`).
- Chuỗi cực dài, ký tự đặc biệt (Unicode tiếng Việt, emoji, `<script>`, `' OR 1=1 --`).
- Nhấn đúp nút liên tục (double-submit / race condition).
- Mạng chậm, timeout, HTTP 400/401/403/404/500.
- Tải lại trang giữa chừng (F5), mở nhiều tab, màn hình mobile (360px) và desktop (1440px).

---

## 4. Quy tắc báo cáo lỗi (Bug Report Format)

```markdown
### [BUG-ID] Mô tả ngắn lỗi
- **Severity**: `SEV-1 | SEV-2 | SEV-3 | SEV-4`
- **File / Location**: `path/to/file.tsx:120`
- **Steps to Reproduce**:
  1. Bước 1
  2. Bước 2
- **Expected**: Hành vi mong đợi
- **Actual**: Hành vi thực tế + lỗi console/stacktrace
- **Suggested Fix**: Gợi ý hướng xử lý (nếu có)
```

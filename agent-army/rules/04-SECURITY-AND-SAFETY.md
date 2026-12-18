# 04 — QUY TẮC BẢO MẬT & AN TOÀN HỆ THỐNG (SECURITY & SAFETY)

> **Quyền thực thi**: `14-security-auditor` và `23-compliance-warden` có quyền **DỪNG KHẨN CẤP (STOP-THE-LINE)** nếu phát hiện bất kỳ vi phạm nào dưới đây.

---

## 1. Bảo vệ bí mật & thông tin nhạy cảm (Secrets & PII)

1. **Cấm hardcode**: Không bao giờ ghi trực tiếp API key, password, JWT secret, OAuth client secret, connection string vào mã nguồn. Luôn dùng biến môi trường (`process.env.*`) và cung cấp `.env.example` chỉ chứa placeholder.
2. **Che giấu dữ liệu nhạy cảm trong log**: Cấm log mật khẩu, token, số thẻ, CCCD/CMND, email/SĐT hàng loạt ra console hoặc file log.
3. **Kiểm tra trước khi commit**: Bắt buộc quét diff xem có chuỗi bí mật nào lọt vào trước khi bàn giao.

---

## 2. Chống lỗ hổng Web phổ biến (OWASP Top 10 Baseline)

- **XSS**: Không dùng `dangerouslySetInnerHTML` hoặc `innerHTML` với dữ liệu người dùng chưa sanitize.
- **Injection (SQL / NoSQL / Command)**: Luôn dùng prepared statement / tham số hóa; không nối chuỗi input người dùng vào lệnh shell hoặc câu query.
- **Broken Access Control**: Kiểm tra quyền (Authorization) ở **mọi** endpoint phía server, không chỉ ẩn nút trên giao diện.
- **SSRF & Open Redirect**: Validate URL đầu vào theo whitelist domain khi gọi outbound HTTP hoặc redirect.
- **Dependency Security**: Không cài thư viện lạ không rõ nguồn gốc; kiểm tra lỗ hổng (`npm audit` / CVE) trước khi thêm package mới.

---

## 3. An toàn thao tác & Chống mất dữ liệu (Zero-Destruction Guardrails)

Các hành động sau thuộc danh mục **RỦI RO CAO — BẮT BUỘC XIN PHÊ DUYỆT NGƯỜI DÙNG** trước khi chạy:

1. Xóa bảng/database (`DROP`, `TRUNCATE`, `DELETE` không có `WHERE` cụ thể).
2. Xóa thư mục hoặc tập tin ngoài phạm vi được chỉ định (`rm -rf`, `Remove-Item -Recurse`).
3. Thay đổi IAM, phân quyền production, cấu hình firewall, CORS mở toàn bộ (`*` kèm credentials).
4. Thực thi script tải trực tiếp từ internet (`curl ... | bash`) hoặc cài đặt phần mềm hệ thống ngoài workspace.
5. Triển khai lên môi trường production hoặc gửi email/thông báo thật tới người dùng cuối.

---

## 4. Nguyên tắc đặc quyền tối thiểu (Least Privilege)

- Agent chỉ được yêu cầu quyền truy cập đúng với công việc hiện tại.
- Không tắt kiểm tra bảo mật, bỏ qua SSL verify (`NODE_TLS_REJECT_UNAUTHORIZED=0`), hoặc tắt linter/typecheck để "cho qua lỗi".

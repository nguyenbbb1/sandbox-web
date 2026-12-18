# WORKFLOW 02 — XỬ LÝ LỖI & KHẨN CẤP (BUGFIX & HOTFIX)

## 1. Luồng sửa lỗi tiêu chuẩn (Bugfix SEV-3 / SEV-4)
1. **Tiếp nhận & Tái hiện**: `12-bug-hunter` hoặc `11-qa-test-engineer` xác nhận lỗi, lập Bug Report chuẩn.
2. **Truy vết nguyên nhân gốc**: `18-codebase-researcher` tìm chính xác `file:line` gây lỗi và đánh giá phạm vi ảnh hưởng.
3. **Sửa lỗi tối thiểu**: Builder tương ứng (`05`–`09`) áp dụng bản vá tối thiểu (Minimal Diff) và viết regression test ngăn lỗi tái diễn.
4. **Kiểm chứng & Review**: `10-code-reviewer` + `11-qa-test-engineer` xác nhận test xanh, build sạch.
5. **Đóng ticket**: `01-commander` báo cáo nguyên nhân gốc + cách sửa + bằng chứng kiểm thử cho Người dùng.

---

## 2. Luồng xử lý sự cố khẩn cấp (Hotfix SEV-1 / SEV-2)
1. **Kích hoạt ứng phó**: `17-sre-incident-responder` nắm quyền chỉ huy hiện trường, đóng băng mọi thay đổi không liên quan.
2. **Ổn định trước (Rollback First)**: Nếu có thể khôi phục nhanh về bản ổn định trước đó, ưu tiên rollback ngay (sau khi báo Human Owner nếu đụng production).
3. **Vá khẩn có kiểm soát**: Builder tạo bản vá tập trung duy nhất vào nguyên nhân gốc -> `14-security-auditor` (nếu liên quan bảo mật) + `11-qa-test-engineer` kiểm tra nhanh luồng sống còn.
4. **Hậu kiểm (Postmortem)**: `17-sre-incident-responder` lập báo cáo RCA (5 Whys), `04-scrum-coordinator` tạo ticket theo dõi các biện pháp phòng ngừa dài hạn.

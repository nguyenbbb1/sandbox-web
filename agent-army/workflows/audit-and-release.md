# WORKFLOW 03 — KIỂM TOÁN TOÀN DIỆN & PHÁT HÀNH (AUDIT & RELEASE)

## Mục tiêu
Đánh giá toàn diện sức khỏe dự án trước khi phát hành lớn hoặc định kỳ dọn dẹp kỹ thuật.

## Các luồng kiểm toán song song
1. **Kiểm toán Bảo mật** (`14-security-auditor`): Quét OWASP, phân quyền, secrets, lỗ hổng dependencies.
2. **Kiểm toán Hiệu năng** (`16-performance-optimizer`): Đo bundle size, thời gian build, Web Vitals, query chậm, memory leak.
3. **Kiểm toán Chất lượng & Trải nghiệm** (`10-code-reviewer`, `12-bug-hunter`, `13-accessibility-auditor`): Rà soát code smell, edge cases, WCAG a11y.
4. **Kiểm toán Tuân thủ & Tài liệu** (`23-compliance-warden`, `22-tech-writer`): Kiểm tra sự đồng bộ giữa README/docs và mã nguồn, kiểm tra `.gitignore`/`.env.example`.

## Tổng hợp & Hành động
- `04-scrum-coordinator` gom toàn bộ phát hiện thành danh sách ưu tiên: `SEV-1` (chặn phát hành) -> `SEV-2` (sửa trước release) -> `SEV-3/4` (đưa vào backlog).
- `24-refactor-janitor` xử lý các ticket dọn dẹp nợ kỹ thuật đã duyệt.
- `15-devops-engineer` chuẩn bị gói build cuối cùng và kịch bản rollback.
- `01-commander` trình báo cáo sẵn sàng phát hành (Release Readiness Report) để **Human Owner** phê duyệt cuối cùng.

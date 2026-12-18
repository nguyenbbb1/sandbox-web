# WORKFLOW 04 — LUỒNG TỐC ĐỘ CAO (FAST-TRACK EXECUTION)

> **Áp dụng cho**: Profile `FAST` (sửa lỗi nhỏ 1–2 file, cập nhật UI/text, chỉnh config đơn giản, thêm hàm tiện ích nhỏ).  
> **Mục tiêu thời gian**: Hoàn tất trong 1 chu kỳ ngắn (2–3 agents), không thủ tục rườm rà nhưng vẫn giữ đủ bằng chứng xác minh.

---

## Luồng thực thi 3 bước

1. **Nạp ngữ cảnh tức thì (0s quét thừa)**:
   - Builder đọc `memory/PROJECT-SNAPSHOT.md` + `memory/KNOWN-PITFALLS.md` và đọc đúng file mục tiêu.
2. **Thực thi tối thiểu (Minimal Diff)**:
   - 01 Builder phù hợp (`05`–`09` hoặc `24-refactor-janitor`) sửa đúng phạm vi, chạy lệnh build/test liên quan.
3. **Kiểm chứng nhanh (Fast Gate)**:
   - `10-code-reviewer` hoặc `11-qa-test-engineer` kiểm tra diff + bằng chứng lệnh chạy.
   - Nếu đụng tới Auth/Input/Secret -> tự động nâng cấp lên `STANDARD` và thêm `14-security-auditor`.
   - Hoàn tất -> trả kết quả ngắn gọn cho Người dùng.

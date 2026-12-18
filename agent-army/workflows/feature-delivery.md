# WORKFLOW 01 — XÂY DỰNG TÍNH NĂNG MỚI (FEATURE DELIVERY — v2.0 PARALLEL)

## Luồng thực thi tối ưu theo Execution Waves (Fan-Out / Fan-In)

```text
[Wave 0: Profile & Memory]
        │
[Wave 1: Discovery — SONG SONG] (02-pm + 18-researcher + 19-scout)
        │
[Wave 2: Design — SONG SONG]    (03-architect + 08-ui-ux + 14-security pre-check)
        │
[Wave 3: DAG Plan]              (04-scrum + 26-parallel-dispatcher)
        │
[Wave 4: Build — SONG SONG]     (05-fe | 06-be | 07-db | 09-api — khác file lock)
        │
[Wave 5: Parallel Gate — SONG SONG] (10-review + 11-qa + 12-bug + 13-a11y + 14-sec)
        │ (Fan-In: gom 1 danh sách sửa duy nhất nếu có lỗi)
[Wave 6: Docs, Memory & Close]  (22-docs + 27-curator + 28-eval -> 01-commander)
```

### Wave 0 — Chọn Profile & Đọc Bộ nhớ chung
- `01-commander` + `25-efficiency-controller` đọc `memory/PROJECT-SNAPSHOT.md`, `memory/KNOWN-PITFALLS.md`, chốt Profile (`STANDARD` hoặc `FULL`).

### Wave 1 — Khảo sát & Chốt yêu cầu (Chạy song song)
- `18-codebase-researcher` khảo sát vùng mã nguồn ảnh hưởng.
- `02-product-manager` chốt User Stories, Scope In/Out và Acceptance Criteria.
- `19-tech-scout` kiểm tra thư viện/tương thích (nếu có công nghệ mới).

### Wave 2 — Thiết kế Kiến trúc & UI/UX (Chạy song song)
- `03-system-architect` lập Tech Spec & danh sách file tác động.
- `08-ui-ux-designer` thiết kế trạng thái UI (nếu có giao diện).
- `14-security-auditor` rà soát nhanh thiết kế nếu liên quan Auth/Dữ liệu nhạy cảm.

### Wave 3 — Chia Ticket & Lập lịch DAG
- `04-scrum-coordinator` tạo Ticket chuẩn + cấp Single-Writer Lock.
- `26-parallel-dispatcher` chia các Ticket thành các Wave song song không trùng file.

### Wave 4 — Triển khai song song
- Các Builder (`05`–`09`) thực thi đồng thời trên các tập file tách biệt, chạy build/test cục bộ và xuất Delta Handoff (< 300 từ).

### Wave 5 — Parallel Gate (Kiểm chứng song song & Gom phản hồi)
- Chạy đồng thời `10-code-reviewer`, `11-qa-test-engineer`, `12-bug-hunter`, `13-accessibility-auditor` (nếu có UI), `14-security-auditor` (nếu có Input/API/Auth) và `23-compliance-warden`.
- `26-parallel-dispatcher` thực hiện **Fan-In**: gộp toàn bộ lỗi `[BLOCKER]` thành **01 danh sách duy nhất** để Builder sửa gọn trong 1 lượt thay vì sửa lắt nhắt nhiều vòng.

### Wave 6 — Đồng bộ tài liệu, Bộ nhớ & Nghiệm thu
- `22-tech-writer` cập nhật tài liệu; `27-context-curator` cập nhật `memory/`; `28-eval-benchmarker` ghi nhận KPI.
- `01-commander` tổng hợp báo cáo hoàn thành kèm bằng chứng gửi Người dùng.

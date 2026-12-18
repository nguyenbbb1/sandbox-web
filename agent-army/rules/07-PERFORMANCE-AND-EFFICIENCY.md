# 07 — QUY TẮC HIỆU SUẤT, HIỆU NĂNG & TỐI ƯU VẬN HÀNH (PERFORMANCE & EFFICIENCY)

> **Mục tiêu**: Giảm 50–70% độ trễ (latency), tiết kiệm token/chi phí tính toán, loại bỏ thao tác lặp lại thừa thãi, nhưng **KHÔNG** đánh đổi độ chính xác, bảo mật hay Definition of Done.

---

## 1. Phân loại quy mô tác vụ (4 Execution Profiles)

`01-commander` phối hợp với `25-efficiency-controller` BẮT BUỘC chọn đúng 1 trong 4 chế độ trước khi huy động quân:

| Profile | Khi nào áp dụng | Số Agent tối đa | Quy trình rút gọn |
| :--- | :--- | :--- | :--- |
| **`FAST`** | Sửa lỗi nhỏ 1–2 file, đổi text/style, câu hỏi kỹ thuật | **2–3 agents** | `18-researcher` (nếu cần) -> Builder -> `10-reviewer` hoặc `11-qa` kiểm chứng nhanh |
| **`STANDARD`** | Tính năng vừa, bugfix đa module, refactor có kiểm soát | **5–8 agents** | `01-commander` + `02-pm`/`03-architect` -> Squad 2 (song song) -> `10-reviewer` + `11-qa` (song song) |
| **`FULL`** | Tính năng lớn, đổi kiến trúc, kiểm toán, phát hành | **10–18 agents** | Đầy đủ 6 giai đoạn + Fan-out song song Squad 3 & Squad 4 + `22-tech-writer` + `23-compliance-warden` |
| **`EMERGENCY`** | Sự cố SEV-1/SEV-2, gãy build chính, lỗ hổng bảo mật khẩn | **3–5 agents** | `17-sre` + `14-security` + Builder vá/rollback -> `11-qa` smoke test -> RCA sau khi ổn định |

> **Luật Cấm Phóng Đại**: Cấm chạy profile `FULL` cho tác vụ thuộc loại `FAST`.

---

## 2. Cơ chế chạy song song (Parallel Fan-Out / Fan-In)

Mọi tác vụ độc lập PHẢI chạy song song thay vì nối tiếp tuần tự (`26-parallel-dispatcher` điều phối):

1. **Pha Khảo sát song song**: `18-codebase-researcher` + `19-tech-scout` + `02-product-manager` chạy đồng thời.
2. **Pha Xây dựng song song**: Các Builder (`05-frontend`, `06-backend`, `07-database`, `08-ui-ux`, `09-api`) chạy đồng thời trên các tập file **không giao nhau** (đảm bảo Single-Writer Lock).
3. **Pha Kiểm chứng song song (Parallel Gate)**: Sau khi Build xong, kích hoạt đồng thời:
   - `10-code-reviewer` (Code Quality)
   - `11-qa-test-engineer` (Tests & DoD)
   - `12-bug-hunter` (Edge Cases)
   - `13-accessibility-auditor` (UI/a11y — nếu có UI)
   - `14-security-auditor` (Security — nếu có Input/Auth/API)
   -> Gộp toàn bộ nhận xét thành **01 danh sách sửa duy nhất** gửi Builder thay vì sửa lắt nhắt 5 lần!

---

## 3. Phân tầng năng lực tính toán (Model Tiering Strategy)

Để tối ưu tốc độ và chi phí, mỗi agent được gán đúng tầng mô hình (`modelTier` trong `roster.json`):

- **`deep` (Suy luận sâu — dùng cho quyết định trọng yếu)**:
  - `01-commander`, `03-system-architect`, `14-security-auditor`, `17-sre-incident-responder`, `23-compliance-warden`.
- **`balanced` (Cân bằng tốc độ & chất lượng — dùng cho xây dựng & kiểm thử)**:
  - `02-product-manager`, `05`–`09` (Squad 2), `10-code-reviewer`, `11-qa-test-engineer`, `12-bug-hunter`, `15-devops`, `16-performance`, `21-ai-prompt-engineer`, `25-efficiency-controller`, `26-parallel-dispatcher`.
- **`fast` (Tốc độ cao, chi phí thấp — dùng cho quét nhanh, gom dữ liệu, dọn dẹp, tài liệu)**:
  - `04-scrum-coordinator`, `13-accessibility-auditor`, `18-codebase-researcher`, `19-tech-scout`, `20-data-analyst`, `22-tech-writer`, `24-refactor-janitor`, `27-context-curator`, `28-eval-benchmarker`.

---

## 4. Kỷ luật Ngữ cảnh & Tiết kiệm Token (Context Budget Rules)

1. **Nạp có chọn lọc (Progressive Disclosure)**: Mỗi agent chỉ nạp `00-CONSTITUTION.md` + đúng danh sách `requiredRules` khai báo trong `roster.json`. Không nhồi toàn bộ 28 file agent vào context.
2. **Đọc Bộ nhớ chung trước khi quét repo**: Luôn đọc `memory/PROJECT-SNAPSHOT.md` và `memory/KNOWN-PITFALLS.md` trước. Cấm 5 agent cùng đọc lại toàn bộ cây thư mục từ đầu.
3. **Bàn giao dạng Delta (Max 250–300 từ)**: Handoff Report chỉ nêu phần thay đổi, đường dẫn `file:line` và kết quả lệnh tóm gọn; không lặp lại đề bài hay dán toàn bộ nội dung file.
4. **Đọc mục tiêu (Targeted Read)**: Khi đọc file lớn, chỉ đọc đúng khoảng dòng cần thiết thay vì đọc cả nghìn dòng.

---

## 5. Chỉ số hiệu năng đội quân (Operational KPIs)

Theo dõi định kỳ bởi `28-eval-benchmarker` và `20-data-analyst` trong `memory/METRICS-DASHBOARD.md`:
- **First-Pass Approval Rate**: Tỷ lệ ticket qua Review/QA ngay lần đầu (Mục tiêu >= 80%).
- **Retry Rate**: Tỷ lệ bước phải thử lại do lỗi (Mục tiêu <= 15%).
- **Parallelism Ratio**: Tỷ lệ bước độc lập được chạy song song (Mục tiêu >= 60%).
- **Zero-Hallucination Score**: Tỷ lệ báo cáo có bằng chứng thật 100% (Mục tiêu = 100%).

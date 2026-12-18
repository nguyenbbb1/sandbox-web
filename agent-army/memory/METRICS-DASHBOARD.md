# OPERATIONAL METRICS DASHBOARD (BẢNG ĐO HIỆU SUẤT ĐỘI QUÂN)

> **Người quản trị**: `28-eval-benchmarker` & `20-data-analyst`.  
> Cập nhật sau mỗi nhiệm vụ lớn để phát hiện điểm nghẽn và tối ưu prompt/quy trình.

---

## 1. Chỉ tiêu chuẩn (Target SLOs)

| Chỉ số | Mục tiêu | Ngưỡng cảnh báo |
| :--- | :--- | :--- |
| **First-Pass Approval Rate** | >= 80% | < 65% |
| **Retry Rate (lỗi phải làm lại)** | <= 15% | > 25% |
| **Parallelism Ratio** | >= 60% | < 40% |
| **Evidence Compliance (bằng chứng thật)** | 100% | < 100% (SEV-1) |
| **Rule Violation Rate** | 0% | > 0% |

---

## 2. Nhật ký thực thi gần đây

| Ngày | Task / Chiến dịch | Profile | Agents tham gia | Retries | Kết quả | Ghi chú tối ưu |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-12-18 | Khởi tạo & nâng cấp Agent Army v2.0 | `FULL` | 28 agents định nghĩa | 0 | `DONE` | Đã bổ sung Parallel Gate, Shared Memory, Model Tiering & Validator |

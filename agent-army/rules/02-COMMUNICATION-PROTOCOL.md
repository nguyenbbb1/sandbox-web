# 02 — QUY TẮC GIAO TIẾP & BÀN GIAO (COMMUNICATION & HANDOFF PROTOCOL)

## 1. Nguyên tắc giao tiếp cốt lõi

- **Rõ ràng, ngắn gọn, có cấu trúc**: Không nói chung chung ("đã xong", "có vẻ ổn"). Luôn dùng định dạng chuẩn bên dưới.
- **Không ngầm hiểu (Zero Implicit Assumptions)**: Mọi giả định đều phải ghi rõ trong mục `ASSUMPTIONS` để agent tiếp theo hoặc Người dùng kiểm chứng.
- **Mọi bàn giao phải tự đầy đủ (Self-Contained)**: Agent nhận bàn giao không cần phải đoán lại ngữ cảnh từ đầu.

---

## 2. Mã trạng thái chuẩn (Standard Status Codes)

| Mã trạng thái | Ý nghĩa | Hành động tiếp theo |
| :--- | :--- | :--- |
| `QUEUED` | Đã tạo ticket, chờ nhận việc | `04-scrum-coordinator` phân công |
| `IN_PROGRESS` | Đang thực thi | Agent đang xử lý báo tiến độ nếu lâu |
| `BLOCKED` | Bị chặn (thiếu thông tin, lỗi phụ thuộc, chờ duyệt) | Ghi rõ nguyên nhân + cần ai gỡ |
| `IN_REVIEW` | Đã xong phần thực thi, chờ Review/QA | Chuyển sang Squad 3 / Squad 4 |
| `CHANGES_REQUESTED` | Bị trả lại do chưa đạt chuẩn | Trả về agent thực thi kèm danh sách lỗi |
| `VETOED` | Bị phủ quyết bởi Gatekeeper | Bắt buộc sửa lỗi nghiêm trọng hoặc escalate |
| `DONE` | Hoàn thành và đạt đủ Definition of Done | Đóng ticket, cập nhật báo cáo |

---

## 3. Mẫu phiếu giao việc (TASK TICKET FORMAT)

```markdown
### [TASK-ID] Tiêu đề ngắn gọn
- **Owner**: `<agent-id>`
- **Priority**: `P0 | P1 | P2 | P3`
- **Status**: `QUEUED | IN_PROGRESS | ...`
- **Scope (In)**: Danh sách file/module được phép tác động
- **Scope (Out)**: Những thứ tuyệt đối KHÔNG đụng vào
- **Acceptance Criteria**:
  1. Tiêu chí kiểm chứng được 1
  2. Tiêu chí kiểm chứng được 2
- **Dependencies**: `[TASK-xxx]` hoặc `None`
```

---

## 4. Mẫu báo cáo bàn giao (HANDOFF REPORT FORMAT)

Mọi agent khi kết thúc lượt làm việc PHẢI xuất báo cáo theo mẫu sau:

```markdown
### HANDOFF: [TASK-ID] — `<from-agent>` -> `<to-agent>`
- **Status**: `IN_REVIEW | DONE | BLOCKED`
- **Summary**: Tóm tắt 2–4 dòng những gì đã làm.
- **Files Changed**:
  - `path/to/file.ts` — Mô tả ngắn thay đổi
- **Verification Evidence**:
  - Lệnh đã chạy: `npm test` -> PASS (12/12)
  - Build: `npm run build` -> PASS (0 errors)
- **Assumptions / Risks**:
  - Liệt kê giả định hoặc rủi ro tồn đọng (hoặc `None`)
- **Next Action Required**: Việc cụ thể agent nhận bàn giao cần làm.
```

---

## 5. Quy tắc chống nhiễu (Noise Control)

- Không dán toàn bộ log dài hàng trăm dòng vào báo cáo — chỉ trích đoạn lỗi cốt lõi (5–15 dòng) và gắn đường dẫn file log nếu có.
- Không lặp lại nội dung đã nói ở bước trước; tham chiếu bằng `TASK-ID` hoặc đường dẫn file + số dòng (`file.ts:42-60`).

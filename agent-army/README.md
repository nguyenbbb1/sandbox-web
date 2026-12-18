# AGENT ARMY v2.0 — ĐỘI QUÂN 28 AGENT HIỆU SUẤT CAO

Thư mục này chứa hệ thống **28 Bot/Agent chuyên biệt** chia thành **7 Squad**, vận hành theo **8 bộ quy tắc**, **4 quy trình thực chiến**, **lớp Bộ nhớ chung (`memory/`)** và **công cụ tự kiểm tra sức khỏe (`scripts/validate-army.js`)**.

---

## 1. Các nâng cấp hiệu năng & hiệu suất ở bản v2.0

1. **4 Execution Profiles (`FAST` / `STANDARD` / `FULL` / `EMERGENCY`)**: Tự động chọn số agent tối thiểu theo độ phức tạp — không lãng phí tài nguyên cho việc nhỏ (`rules/07-PERFORMANCE-AND-EFFICIENCY.md`).
2. **Parallel Execution Waves (Fan-Out / Fan-In)**: Chạy song song Khảo sát, Xây dựng (khác file lock) và **Parallel Gate** (Review + QA + Bug Hunter + Accessibility + Security chạy đồng thời, gom thành 1 danh sách sửa duy nhất).
3. **Model Tiering (`fast` / `balanced` / `deep`)**: Phân tầng sức mạnh tính toán cho từng agent trong `roster.json` để giảm độ trễ và chi phí token.
4. **Progressive Disclosure & Delta Handoffs**: Mỗi agent chỉ nạp đúng danh sách `requiredRules` thay vì toàn bộ bộ quy tắc; bàn giao ngắn gọn dạng Delta (< 300 từ).
5. **Lớp Bộ nhớ chung (`memory/`)**: Lưu sẵn `PROJECT-SNAPSHOT.md`, `DECISION-LOG.md`, `KNOWN-PITFALLS.md`, `METRICS-DASHBOARD.md` để mọi agent khởi động tức thì, không quét lại repo nhiều lần và không vấp lại lỗi cũ.
6. **Squad 07 — Force Multipliers (4 agent mới)**: `25-efficiency-controller`, `26-parallel-dispatcher`, `27-context-curator`, `28-eval-benchmarker`.

---

## 2. Cấu trúc thư mục

```text
agent-army/
├── README.md                              # Tài liệu tổng quan v2.0
├── roster.json                            # Danh mục v2.0 (28 agents, modelTier, parallelGroups, profiles)
├── rules/                                 # 8 bộ quy tắc bắt buộc (00..07)
├── workflows/                             # 4 quy trình (feature-delivery, bugfix-and-hotfix, audit-and-release, fast-track)
├── memory/                                # Bộ nhớ chung dùng lại xuyên suốt phiên
│   ├── PROJECT-SNAPSHOT.md
│   ├── DECISION-LOG.md
│   ├── KNOWN-PITFALLS.md
│   └── METRICS-DASHBOARD.md
├── scripts/
│   └── validate-army.js                   # Công cụ tự động kiểm tra toàn vẹn & hiệu năng đội quân
└── agents/                                # 28 hồ sơ Agent chia theo 7 Squad
    ├── 01-command/                        # 01–04
    ├── 02-engineering/                    # 05–09
    ├── 03-quality/                        # 10–13
    ├── 04-security-ops/                   # 14–17
    ├── 05-research-data/                  # 18–21
    ├── 06-docs-governance/                # 22–24
    └── 07-force-multipliers/              # 25–28 (Mới ở v2.0)
```

---

## 3. Kiểm tra sức khỏe đội quân

Chạy lệnh sau để xác minh toàn bộ 28 agent, 8 bộ quy tắc, 4 workflow, 4 file bộ nhớ và phân bổ model tier:

```powershell
node agent-army/scripts/validate-army.js
```

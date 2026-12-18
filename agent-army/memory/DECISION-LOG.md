# ARCHITECTURE DECISION LOG (ADR)

> **Người quản trị**: `03-system-architect` & `27-context-curator`.  
> **Quy tắc**: Không tranh luận lại các quyết định đã `ACCEPTED` trừ khi có yêu cầu thay đổi mới từ Human Owner hoặc phát sinh rủi ro SEV-1/SEV-2.

---

## ADR-001: Dùng UmiJS 3 + React 17 + Ant Design 4 cho `src/`
- **Status**: `ACCEPTED`
- **Context**: Thư mục `src/` được mang từ nền tảng WEB BASE V3 (UmiJS 3 + Ant Design Pro) và máy hiện chạy Node `v16.20.2`.
- **Decision**: Sử dụng `umi@3.5.41`, `react@17.0.2`, `antd@4.24.16`, `webpack5: {}`.
- **Consequences**: Biên dịch sạch không cần viết lại mã nguồn; cài gói dùng `--legacy-peer-deps`.

## ADR-002: Kiến trúc Agent Army v2.0 (28 Agents, 7 Squads, Parallel Gate)
- **Status**: `ACCEPTED`
- **Context**: Nâng cấp đội quân từ 24 lên 28 agent nhằm tối ưu tốc độ thực thi, giảm tiêu thụ token và tránh quét lại ngữ cảnh nhiều lần.
- **Decision**: Áp dụng 4 Execution Profiles (`FAST/STANDARD/FULL/EMERGENCY`), chạy song song Fan-Out/Fan-In, phân tầng Model Tier (`fast/balanced/deep`) và lớp bộ nhớ chung `agent-army/memory/`.
- **Consequences**: Giảm mạnh độ trễ và vòng ping-pong review mà vẫn giữ nguyên 4 Gatekeeper có quyền `VETO`.

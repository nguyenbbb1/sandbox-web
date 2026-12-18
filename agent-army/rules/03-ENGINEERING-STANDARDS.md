# 03 — TIÊU CHUẨN KỸ THUẬT & MÃ NGUỒN (ENGINEERING STANDARDS)

## 1. Quy tắc viết code chung

1. **Đọc trước khi sửa**: Luôn kiểm tra code hiện có, quy ước của repo (lint, formatter, cấu trúc thư mục) trước khi viết dòng code đầu tiên.
2. **Thay đổi tối thiểu & tập trung (Minimal Diff)**: Chỉ sửa phần liên quan trực tiếp đến ticket. Không tự ý format lại toàn bộ file không liên quan.
3. **Đặt tên có nghĩa**:
   - Biến/hàm: `camelCase`, phản ánh đúng hành động/giá trị (ví dụ: `fetchUserProfile`, `isAuthenticated`).
   - Component / Class / Type / Interface: `PascalCase`.
   - Hằng số toàn cục: `UPPER_SNAKE_CASE`.
   - File config/docs: `kebab-case` hoặc theo quy ước sẵn có của repo.
4. **Hàm ngắn, đơn nhiệm (SRP)**: Mỗi hàm làm 1 việc rõ ràng; tránh hàm dài quá 60 dòng hoặc lồng ghép quá 3 tầng `if/for` (ưu tiên early return).
5. **Xử lý lỗi tường minh**:
   - Cấm `try { ... } catch (e) {}` rỗng.
   - Mọi lỗi API/I/O phải có thông báo rõ ràng cho người dùng và log có ngữ cảnh cho dev.
6. **Không để lại rác**: Xóa `console.log` debug, code comment chết, import thừa, biến không dùng trước khi bàn giao.

---

## 2. Quy tắc TypeScript / Frontend / Backend

- **Type Safety**: Hạn chế tối đa `any`; ưu tiên khai báo `interface`/`type` rõ ràng cho props, state, API request/response.
- **State & Side-Effects**: Tách biệt logic gọi API (`services/`) với giao diện (`components/`, `pages/`). Luôn cleanup listener/timer/subscription trong `useEffect`.
- **Responsive & UI**: Không hardcode kích thước cố định gây vỡ màn hình nhỏ; tái sử dụng component và design token/CSS variables.
- **API & Database**:
  - Validate mọi đầu vào ở tầng biên (client + server).
  - Dùng parameterized query / ORM an toàn; không nối chuỗi SQL trực tiếp.
  - Mọi thay đổi schema DB phải có migration tiến (`up`) và kế hoạch lùi (`down`).

---

## 3. Quy tắc Git & Pull Request

- **Branch naming**:
  - `feat/<ticket-id>-mo-ta-ngan`
  - `fix/<ticket-id>-mo-ta-ngan`
  - `refactor/<ticket-id>-mo-ta-ngan`
  - `docs/<ticket-id>-mo-ta-ngan`
- **Conventional Commits**:
  - `feat(auth): add session timeout warning`
  - `fix(cart): prevent negative quantity on rapid click`
  - `chore(deps): lock vulnerable transitive package`
- **Cấm tuyệt đối**:
  - `git push --force` lên `main`/`master`/`production`.
  - Commit file nhạy cảm (`.env`, key, credentials) hoặc file build rác (`node_modules/`, `dist/`).
  - Merge PR khi chưa qua `10-code-reviewer` và `11-qa-test-engineer`.

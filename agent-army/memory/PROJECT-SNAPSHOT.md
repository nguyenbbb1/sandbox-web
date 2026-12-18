# PROJECT SNAPSHOT (BỘ NHỚ CHUNG — CẬP NHẬT TỰ ĐỘNG)

> **Người quản trị**: `27-context-curator` (dựa trên khảo sát từ `18-codebase-researcher`).  
> **Mục đích**: Mọi agent đọc file này TRƯỚC TIÊN để có ngữ cảnh tức thì mà không phải quét lại toàn bộ dự án.

---

## 1. Thông tin môi trường & Stack hiện tại
- **Workspace**: `d:\App\Code\Folder\DuAnWebTest`
- **OS / Shell**: Windows / PowerShell 5.1 (dùng `;`, không dùng `&&`)
- **Runtime**: Node `v16.20.2`, npm `8.19.4`
- **Web App Stack**: UmiJS `3.5.41` + React `17.0.2` + TypeScript `4.9.5` + Ant Design `4.24.16` + Less + Webpack 5
- **Lệnh chính**:
  - Cài đặt: `npm install --legacy-peer-deps`
  - Chạy dev: `npm start` (mặc định `http://localhost:8000`)
  - Build kiểm tra: `npx umi build`
  - Kiểm tra đội quân agent: `node agent-army/scripts/validate-army.js`

## 2. Cấu trúc thư mục cốt lõi
- `config/` — `config.ts`, `routes.ts`, `defaultSettings.ts`
- `src/` — Mã nguồn UmiJS 3 + Ant Design Pro (`pages/`, `components/`, `services/`, `models/`, `styles/`, `utils/`, `locales/`)
- `public/` — Tài nguyên tĩnh (`favicon.svg`)
- `agent-army/` — Hệ thống 28 Bot/Agent, 8 bộ quy tắc, 4 workflow và bộ nhớ chung

## 3. Quy ước quan trọng
- Alias đường dẫn: `@/*` -> `./src/*`, `@@/*` -> `./src/.umi/*`.
- Chế độ sandbox OIDC: Khi `APP_CONFIG_KEYCLOAK_AUTHORITY` rỗng, `OIDCBounder` giữ `<AuthProvider>` với giá trị dự phòng và bỏ qua redirect Keycloak.

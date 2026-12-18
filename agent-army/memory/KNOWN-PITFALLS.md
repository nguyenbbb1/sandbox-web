# KNOWN PITFALLS & LESSONS LEARNED (CÁC BẪY ĐÃ BIẾT)

> **Người quản trị**: `27-context-curator` & `17-sre-incident-responder`.  
> **Quy tắc**: Mọi lỗi môi trường hoặc bẫy kỹ thuật đã từng gặp phải ghi vào đây ngay để không agent nào vấp lại lần thứ 2.

---

1. **PowerShell 5.1 không hỗ trợ `&&` / `||`**: Luôn dùng `;` và kiểm tra `$LASTEXITCODE`. Với `Invoke-WebRequest` trong terminal không tương tác, đặt `$ProgressPreference = 'SilentlyContinue'` để tránh lỗi Win32 console buffer.
2. **Node v16.20.2**: Không nâng cấp sang Vite 5+ hoặc package yêu cầu Node >= 18/20 khi chưa nâng cấp Node. Dùng `--legacy-peer-deps` khi chạy `npm install` với hệ sinh thái UmiJS 3 / React 17.
3. **UmiJS 3.5+ không hỗ trợ key `esbuild` trong `config/config.ts`**: Xóa key `esbuild` nếu gặp `Invalid config key: esbuild`.
4. **Bỏ qua `<AuthProvider>` gây crash `useAuth()`**: Không được return sớm trước `<AuthProvider>` trong `src/components/OIDCBounder/index.tsx` vì các component con (như `OneSignalBounder`) gọi `useAuth()`. Luôn giữ `<AuthProvider>` với giá trị fallback và đặt `isUnauth = !oidcConfig.authority || ...`.
5. **Thư mục `src/.umi/` cũ chứa đường dẫn tuyệt đối của máy/dự án khác**: Luôn xóa `src/.umi/` và chạy `npx umi generate tmp` khi chuyển mã nguồn sang workspace mới.

# Web Game Sandbox (UmiJS 3 + React + TypeScript)

Bộ sưu tập 7 mini-game tương tác trên nền tảng **React 17 + TypeScript + Ant Design 4 + UmiJS 3 + HTML5 Canvas**, kèm hệ thống tài liệu đội quân AI **Agent Army v2.0** (`agent-army/`).

## Danh sách trò chơi

| Game | Đường dẫn | Điểm nổi bật |
| :--- | :--- | :--- |
| **Cờ Vua (Chess)** | `/chess` | Bot AI hiệu chỉnh ELO `400–2800` (engine số nguyên tốc độ cao, Zobrist TT, Quiescence, sách khai cuộc), thanh đánh giá, Undo & xoay bàn cờ |
| **Pac-Man 1980** | `/pacman` | Mê cung 28×31 chuẩn máy thùng Namco (244 hạt), AI 4 ma riêng biệt, chu kỳ Scatter/Chase, mắt ma bay về nhà, trái cây thưởng & âm thanh Web Audio |
| **Dinorun** | `/khung-long` | Game khủng long mất mạng 60fps, cúi né thằn lằn bay, chu kỳ Ngày/Đêm & âm thanh retro |
| **Flappy Bird** | `/flappy-bird` | Vật lý bay mượt 60fps, 3 độ khó (có ống di chuyển), hệ thống huy chương & âm thanh |
| **Slot Machine** | `/slot-machine` | Máy quay 3 cuộn, Turbo/Auto-Spin, bảng trả thưởng, ngân hàng nhà cái & menu Cheat Code ẩn (click 5 lần vào tiêu đề máy) |
| **Đoán Số** | `/doan-so` | 4 mức độ khó, thanh thu hẹp phạm vi trực quan, chỉ báo Nóng/Lạnh, gợi ý thông minh & lưu kỷ lục |
| **Kéo Búa Bao** | `/keo-bua-bao` | Chế độ Tự do / BO3 / BO5, AI Đọc bài học thói quen, phím tắt `1/2/3` & thống kê chi tiết |

## Cách chạy cục bộ

> Khuyến nghị Node.js `v16.x` (đã kiểm chứng trên `v16.20.2`).

```bash
npm install --legacy-peer-deps
npm start
```

Mở trình duyệt tại `http://localhost:8000`.

## Build sản phẩm

```bash
npm run build
```

## Kiểm tra hệ thống Agent Army v2.0

```bash
node agent-army/scripts/validate-army.js
```

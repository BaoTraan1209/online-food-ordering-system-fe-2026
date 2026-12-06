<div align="center">

# 🍣 Online Food Ordering System Frontend


![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A518-339933?logo=nodedotjs&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

</div>

---

## 📖 Mục lục

- [Giới thiệu](#-giới-thiệu)
- [Yêu cầu hệ thống](#-yêu-cầu-hệ-thống)
- [Bắt đầu nhanh](#-bắt-đầu-nhanh)
- [Cấu hình môi trường](#%EF%B8%8F-cấu-hình-môi-trường)
- [Các lệnh thường dùng](#-các-lệnh-thường-dùng)
- [Build và triển khai](#-build-và-triển-khai)
- [Khắc phục sự cố](#-khắc-phục-sự-cố)

---

## 🌸 Giới thiệu

SushiKawaii Frontend là ứng dụng **React + Vite**, giao tiếp với hệ thống backend theo kiến trúc **SOA** thông qua API Gateway (Nginx).

Trong môi trường phát triển, Vite sẽ proxy mọi request `/api/*` tới gateway, giúp tránh lỗi CORS khi chạy local.

## 📋 Yêu cầu hệ thống

| Công cụ | Phiên bản |
|---|---|
| Node.js | 18 trở lên |
| npm | Đi kèm Node.js |
| Docker & Docker Compose | Phiên bản mới nhất |
| Backend | Đang chạy ở cổng `80` |

## 🚀 Bắt đầu nhanh

### 1. Khởi chạy Backend

Tại thư mục `BE`:

```powershell
docker compose up -d --build
docker compose ps
```

API Gateway sẽ khả dụng tại `http://localhost`.

Để dừng backend:

```powershell
docker compose down
```

### 2. Cấu hình Frontend

Tại thư mục `FE`, tạo file `.env` từ file mẫu:

```powershell
Copy-Item .env.example .env
```

### 3. Cài đặt và chạy

```powershell
npm install
npm run dev
```

Truy cập ứng dụng tại 👉 **http://localhost:5173**

## ⚙️ Cấu hình môi trường

Giá trị mặc định trong `.env`:

```env
VITE_PROXY_TARGET=http://127.0.0.1:80
VITE_API_BASE_URL=/api
```

| Biến | Mô tả | Mặc định |
|---|---|---|
| `VITE_PROXY_TARGET` | Địa chỉ API Gateway mà Vite proxy tới (chỉ dùng khi dev) | `http://127.0.0.1:80` |
| `VITE_API_BASE_URL` | Đường dẫn gốc của API mà frontend gọi | `/api` |

> 💡 **Lưu ý:** Khi chạy Docker local, Nginx mở API Gateway ở cổng `80`. Nếu gateway dùng địa chỉ khác, hãy cập nhật `VITE_PROXY_TARGET` cho phù hợp.

## 🧰 Các lệnh thường dùng

| Lệnh | Mô tả |
|---|---|
| `npm install` | Cài đặt dependencies |
| `npm run dev` | Chạy development server |
| `npm run build` | Build bản production |
| `npm run preview` | Xem thử bản build production |

## 📦 Build và triển khai

Tạo bản build production:

```powershell
npm run build
```

Xem thử bản build:

```powershell
npm run preview
```

### Cấu hình API cho production

Đặt `VITE_API_BASE_URL` thành URL API đã triển khai **trước khi** chạy `npm run build`:

```env
VITE_API_BASE_URL=https://api.example.com/api
```

> ⚠️ Biến `VITE_*` được nhúng vào bundle tại thời điểm build, vì vậy cần build lại nếu thay đổi giá trị này.

## 🛠 Khắc phục sự cố

| Vấn đề | Cách xử lý |
|---|---|
| Request `/api` bị lỗi kết nối | Kiểm tra backend đã chạy bằng `docker compose ps` |
| Cổng `80` đã bị chiếm dụng | Dừng dịch vụ đang dùng cổng 80 hoặc đổi cổng gateway rồi cập nhật `VITE_PROXY_TARGET` |
| Đổi `.env` nhưng không có hiệu lực | Khởi động lại `npm run dev` |
| Bản production gọi sai API | Kiểm tra `VITE_API_BASE_URL` và build lại |
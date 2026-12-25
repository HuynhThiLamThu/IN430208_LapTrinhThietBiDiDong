# Coffee Finder

Ứng dụng tìm quán cà phê gần vị trí hiện tại, được xây dựng bằng React Native, Expo và TypeScript.

## Tính năng

- Xác định vị trí và tên khu vực hiện tại.
- Tìm quán cà phê trong bán kính 3 km qua dữ liệu OpenStreetMap.
- Hiển thị địa chỉ, khoảng cách và giờ mở cửa khi có dữ liệu.
- Tìm kiếm, lọc và đánh dấu quán yêu thích.
- Làm mới danh sách quán.

## Cài đặt và chạy

```bash
npm install
npx expo start
```

Quét mã QR bằng ứng dụng tương thích với dự án hoặc mở trên trình giả lập. Cấp quyền vị trí và bật dịch vụ định vị để tìm quán gần bạn. Ứng dụng cần kết nối Internet để lấy dữ liệu quán.

## Cấu trúc thư mục

- `src/app/` chứa các màn hình và bố cục điều hướng.
- `src/components/` chứa các thành phần giao diện.
- `src/services/` chứa phần lấy dữ liệu quán.
- `src/types/` chứa định nghĩa kiểu dữ liệu.
- `src/utils/` chứa hàm tính khoảng cách.
- `assets/` chứa hình ảnh và biểu tượng.

## Kiểm tra

```bash
npx expo lint
npx tsc --noEmit
```

Dữ liệu quán được cung cấp bởi OpenStreetMap thông qua Overpass API.

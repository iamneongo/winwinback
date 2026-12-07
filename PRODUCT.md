# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

Khách hàng Việt Nam mua sắm trên Shopee và TikTok Shop. App mobile chỉ bao gồm chức năng khách hàng; không bao gồm quản trị hoặc cổng cộng tác viên/biên tập bài viết (xác nhận trong chat).

## Product Purpose

Tạo link sản phẩm có hoàn tiền, theo dõi đơn hàng, nhận tiền vào ví và gửi yêu cầu rút về ngân hàng. Tài khoản, số dư và đơn hàng dùng chung với website.

## Capabilities and Constraints

Web dùng Next.js, Better Auth và Postgres. App dùng React Native + Expo + TypeScript + NativeWind, dành cho Android và iOS. Email phải được xác minh trước đăng nhập. Nghiệp vụ và giới hạn rút tiền do backend quyết định.

## Brand Commitments

App mobile mở vào đăng nhập hoặc Tổng quan khách hàng. Không đưa landing page marketing, hero quảng bá hoặc banner tiếp thị của website vào app (yêu cầu trong chat). Giữ các chức năng thao tác tài khoản và mua sắm.

Giữ nguyên giao diện mobile web hiện tại: bố cục, nội dung tiếng Việt, màu, logo, hình ảnh và dock điều hướng. Không thiết kế lại. Các inset hệ điều hành và bàn phím cần xử lý bằng native API.

## Evidence on Hand

`src/app/dashboard`, `src/components/dashboard`, `src/app/globals.css`, `public/images` và `public/icons` là nguồn đối chiếu. Độ khớp hình ảnh trên thiết bị cần được đo, không tự coi là đã đạt 100%.

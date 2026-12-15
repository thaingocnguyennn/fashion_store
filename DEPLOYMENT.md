# Production Deployment Guide (Supabase + Render + Vercel)

## 1. Database — Supabase (PostgreSQL)
1. Tạo project mới trên [Supabase](https://supabase.com).
2. Vào **Project Settings → Database → Connection string**:
   - **`DATABASE_URL`**: Chọn **Transaction pooler** (cổng `6543`), thêm `?pgbouncer=true` ở cuối.
   - **`DIRECT_URL`**: Chọn **Direct connection** (cổng `5432`) để Prisma chạy migration.

---

## 2. Backend (`apps/api`) — Render
Repo đã có sẵn [`render.yaml`](./render.yaml) ở thư mục gốc.
1. Tạo **Web Service** trên [Render](https://render.com) (hoặc dùng Blueprint từ `render.yaml`).
2. Cấu hình:
   - **Build Command**:
     ```bash
     pnpm install --frozen-lockfile --prod=false && pnpm --filter @fashion-store/shared build && pnpm --filter @fashion-store/api prisma:generate && pnpm --filter @fashion-store/api build
     ```
   - **Start Command**:
     ```bash
     pnpm --filter @fashion-store/api exec prisma migrate deploy && node apps/api/dist/src/main.js
     ```
   - **Health Check Path**: `/api/health`
3. Thêm **Environment Variables**:
   - `NODE_ENV=production`
   - `DATABASE_URL` (Supabase pooler URL)
   - `DIRECT_URL` (Supabase direct URL)
   - `JWT_ACCESS_SECRET` (chuỗi ngẫu nhiên mạnh)
   - `JWT_REFRESH_SECRET` (chuỗi ngẫu nhiên mạnh)
   - `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`
4. (Chỉ chạy 1 lần đầu) Seed dữ liệu RBAC & tài khoản `SUPER_ADMIN` qua Render Shell hoặc từ local trỏ `DATABASE_URL` sang Supabase:
   ```bash
   pnpm --filter @fashion-store/api prisma:seed
   ```

---

## 3. Frontend (`apps/web`) — Vercel
1. Import repository lên [Vercel](https://vercel.com).
2. Trong **Project Settings**:
   - **Root Directory**: `apps/web`
   - **Framework Preset**: `Next.js`
   - **Install Command**: `cd ../.. && pnpm install --frozen-lockfile --prod=false`
   - **Build Command**: `cd ../.. && pnpm --filter @fashion-store/shared build && pnpm --filter @fashion-store/web build`
3. Thêm **Environment Variable**:
   - `NEXT_PUBLIC_API_URL=https://<your-render-api>.onrender.com/api`
4. Deploy xong, copy domain Vercel cập nhật lại vào `CORS_ORIGIN` trên Render.

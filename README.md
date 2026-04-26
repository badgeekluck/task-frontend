# Task Manager — Frontend

Laravel REST API üzerine yazılmış Next.js 15 task yönetim arayüzü.

**Backend repository:** [task-service](https://github.com/badgeekluck/task-service)
Bu frontend tek başına çalışmaz — backend'in ayağa kalkmış olması ve aynı Docker network'üne bağlanması gerekir. Önce backend'i kur, sonra buraya dön.

## Mimari

Bu uygulama klasik bir SPA değil. Tarayıcı doğrudan Laravel ile konuşmuyor; arada **Next.js bir BFF (Backend for Frontend) katmanı** olarak duruyor. Sebep: Sanctum token'ını HttpOnly cookie'de tutmak ve XSS'e karşı korumak.

```
Tarayıcı  ──fetch /api/*──▶  Next.js Route Handler  ──Bearer──▶  Laravel API
                                  │
                                  └─ HttpOnly cookie'den
                                     token okur, header'a
                                     ekleyip forward eder
```

Akış üç katmandan oluşuyor:

- **Tarayıcı**: Axios her zaman kendi origin'indeki `/api/*` adreslerini çağırır. Token JavaScript'e hiç dokunmaz.
- **Next.js sunucusu**: Route handler'lar (`src/app/api/...`) cookie'den token'ı okur, Laravel'a Bearer header ile gider, cevabı pass-through eder. Sayfa erişim kontrolü `src/middleware.ts`'de — cookie yoksa `/login`'e redirect.
- **Laravel**: Tüm iş mantığı ve Sanctum auth burada.

### Auth akışı

`POST /api/auth/login` → Next handler Laravel'a istek atar → dönen token `task_token` adlı **HttpOnly + SameSite=Lax** cookie'ye yazılır → tarayıcıya sadece `{ ok: true }` döner. Logout cookie'yi siler ve Laravel'a `/logout` çağırır.

### State machine

Task durumları arasındaki geçişler `src/lib/types/task.ts` içinde tek bir map'te tanımlı:

```
pending      → in_progress, cancelled
in_progress  → completed, cancelled
completed    → (terminal)
cancelled    → (terminal)
```

UI bu map'e göre **sadece geçerli geçiş butonlarını** render eder. Mutation öncesi `canTransition()` ile defansif kontrol de yapılır — UI bug'ına karşı güvence.

## Stack

- **Next.js 15** (App Router, React 19, standalone output)
- **TypeScript 5**
- **Tailwind CSS** + **shadcn/ui** (Radix UI primitive'leri)
- **TanStack Query 5** — server cache, invalidation, loading/error state
- **Axios** — interceptor'lı HTTP client (401 → otomatik redirect)
- **react-hook-form + Zod** — tek schema'dan tip + validation
- **sonner** — toast bildirimleri

## Klasör Yapısı

```
src/
├── app/
│   ├── (auth)/{login,register}        # Public sayfalar — auth layout
│   ├── (app)/{layout,tasks}           # Protected sayfalar — header + nav
│   ├── api/
│   │   ├── auth/{login,register,logout}/route.ts
│   │   ├── tasks/route.ts
│   │   └── tasks/[id]/route.ts
│   └── page.tsx                       # / → cookie varsa /tasks, yoksa /login
├── components/
│   ├── tasks/                         # task-card, task-filters, status-actions, ...
│   ├── auth/logout-button.tsx
│   └── ui/                            # shadcn primitive'leri
├── lib/
│   ├── api/
│   │   ├── client.ts                  # browser axios → /api/*
│   │   ├── server.ts                  # serverFetch → Laravel
│   │   ├── proxy.ts                   # route handler → Laravel proxy helper
│   │   ├── auth.ts                    # login/register/logout client
│   │   └── tasks.ts                   # task CRUD client
│   ├── auth/session.ts                # cookie helper'ları
│   ├── hooks/                         # use-tasks, use-debounce
│   ├── types/                         # Task, TaskStatus, state machine map
│   └── form-utils.ts                  # Laravel error → react-hook-form
└── middleware.ts                      # cookie kontrolü, redirect
```

## Çalıştırma

```bash
# Bağımlılıklar
npm install

# .env.local oluştur (alttaki tabloya bak)
# Geliştirme
npm run dev          # http://localhost:3000

# Production build
npm run build
npm run start

# Tip kontrolü
npm run typecheck
```

## Environment Değişkenleri

| Değişken              | Default                          | Açıklama                                                     |
| --------------------- | -------------------------------- | ------------------------------------------------------------ |
| `API_BASE_URL`        | `http://localhost:8000/api/v1`   | Laravel API. **Server-side**, tarayıcıya sızmaz.             |
| `COOKIE_NAME`         | `task_token`                     | Sanctum token'ının saklanacağı cookie adı.                   |
| `COOKIE_SECURE`       | `false`                          | Production'da `true` yapın — sadece HTTPS üzerinden gönderilir. |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000`          | Public, debug/log amaçlı.                                    |

## Docker

Frontend ve backend ayrı `docker-compose` stack'leri ama **aynı external Docker network'üne** (`task-app`) bağlanırlar. Container içinden Laravel'a alias üzerinden (`http://app:80/api/v1`) erişilir, host'tan ise `http://localhost:8000`.

### Sıfırdan kurulum

```bash
# 1) Ortak network'ü bir kez oluştur (zaten varsa hata verir, görmezden gel)
docker network create task-app

# 2) Önce backend'i ayağa kaldır (task-service repo'sunda)
cd ../task-service
docker compose up -d
docker compose exec app php artisan migrate --seed   # ilk kurulumda

# 3) Sonra frontend
cd ../frontend
docker compose up --build -d
```

Ardından:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000/api/v1

### Yeniden başlatma

```bash
# Frontend'in bir önceki çalışan instance'ını yenile
docker compose up --build -d --force-recreate
```

Multi-stage Dockerfile + Next.js `output: "standalone"` modu sayesinde production image küçüktür (~150MB) ve sadece runtime için gerekli dosyaları içerir.

## API Sözleşmesi

| Method   | Path                | Notlar                                       |
| -------- | ------------------- | -------------------------------------------- |
| `POST`   | `/register`         | Token döndürürse otomatik login              |
| `POST`   | `/login`            | `{ token }` döner → cookie'ye yazılır         |
| `POST`   | `/logout`           | Bearer gerekli, cookie temizlenir            |
| `GET`    | `/tasks`            | filtreler: `status, priority, search, per_page, page` |
| `POST`   | `/tasks`            | `{ title, description?, priority, due_date? }` |
| `GET`    | `/tasks/{id}`       | tek task                                     |
| `PATCH`  | `/tasks/{id}`       | tüm alanlar opsiyonel                        |
| `DELETE` | `/tasks/{id}`       | `204 No Content`                             |

Hata formatı her endpoint'te aynı:

```json
{
  "message": "İnsanca okunabilir hata",
  "errors": {
    "title": ["Başlık zorunludur."]
  }
}
```

`src/lib/form-utils.ts` bu formatı react-hook-form'un `setError` API'sine eşler — alana özel hatalar input'un altında, eşlenmemiş hatalar form üstünde özet olarak gösterilir.

## Geliştirme Notları

- **URL state senkronu**: `/tasks` sayfasındaki tüm filtreler URL'e yansır. Paylaşılabilir, geri tuşu ile gezilebilir.
- **Debounced search**: 350ms — kullanıcı yazmayı bitirmeden istek atılmaz.
- **React Query devtools**: Sadece development modunda yüklenir.
- **Pagination**: Laravel'in resource collection meta'sından beslenir (`current_page`, `last_page`, `total`, ...).
- **CSRF**: Sanctum token modunda CSRF gerektirmez. Cookie-mode'a geçilirse `/sanctum/csrf-cookie` çağrısı eklenmelidir.

## Production Kontrol Listesi

- `COOKIE_SECURE=true` (HTTPS arkasında)
- `API_BASE_URL` HTTPS varyantına çevrildi
- Laravel CORS frontend origin'ine açık
- `/api/health` 200 dönüyor (Docker healthcheck için)

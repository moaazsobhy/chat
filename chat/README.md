# Customs Chat Deploy

## Vercel

هذا المشروع صار جاهزًا للنشر على `Vercel` مباشرة:

- الواجهة داخل `public/`
- الـ API داخل `api/`

## الخطوات

1. ارفع المشروع إلى GitHub.
2. ادخل `Vercel`.
3. اختر `Add New Project`.
4. اربط حساب GitHub ثم اختر المستودع.
5. اترك الإعدادات الافتراضية كما هي.
6. أضف Environment Variables:
   - `OPENAI_API_KEY`
   - `OPENAI_MODEL` = `gpt-4o-mini`
7. اضغط `Deploy`.

## بعد النشر

- الواجهة ستعمل من نفس رابط Vercel.
- الشات سيرسل إلى:
  - `/api/chat`

## اختبار

- Health check:
  - `/api/health`
- Endpoint الشات:
  - `/api/chat`

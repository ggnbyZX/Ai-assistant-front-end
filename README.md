# ნაბიჯი (Nabiji AI) — Front-End

> **„არა მზა პასუხი — გააზრებული პირველი ნაბიჯი ყოველ გაკვეთილზე.“**

ეს არის **ნაბიჯი (Nabiji AI)** სოკრატული სასკოლო AI ასისტენტის დამოუკიდებელი **Front-End** აპლიკაცია (React 19 + TypeScript + Vite + React Router + Tailwind CSS v4).

- **ცოცხალი საიტი (Vercel + `/api/*` Proxy):** https://ai-assistant2-front-end.vercel.app
- **Back-End API (Render):** https://ai-assistant-back-end.onrender.com
- **Back-End რეპოზიტორი:** https://github.com/ggnbyZX/Ai-assistant-back-end

---

## ერთ ბმულზე მუშაობა (Vercel Proxy)

`vercel.json`-ში გაწერილია `/api/:path*` → `https://ai-assistant-back-end.onrender.com/api/:path*` rewrite წესი.
ამის წყალობით Front-End-იც და Back-End API-ც ერთსა და იმავე ბმულზე (`https://ai-assistant2-front-end.vercel.app`) მუშაობს — Vercel-ზე `VITE_API_URL`-ის მითითება საჭირო აღარ არის.

---

## გამოყენებული ტექნოლოგიები

- **UI / Framework**: React 19, TypeScript, Vite 8
- **ნავიგაცია**: React Router DOM (`BrowserRouter`, `Routes`, `ProtectedRoute`)
- **სტილიზაცია & UX**: Tailwind CSS v4 (Mobile-First Responsive Design), Dark/Light თემა, Lucide React იკონები, ანიმირებული „ნაბიჯი-ბოტი“ და კონფეტის ეფექტი
- **API კომუნიკაცია**: RESTful Fetch კლიენტი JWT `Bearer` ავტორიზაციით (`src/lib/api.ts`)
- **ბრენდინგი**: თიბისი განათლების ლოგო (`public/tbc-logo.png`) ლინკით [tbceducation.ge](https://www.tbceducation.ge/)-ზე

---

## გვერდები და მარშრუტები

- `/` — **სოკრატული AI ასისტენტი** (მინიშნებები, მცდელობის შემოწმება, ფოტო-ამოცნობა, ინტერაქტიული გრაფიკი, ტვინის გახურების გამოცანა)
- `/quiz` — **სწრაფი ქვიზი** (დიაგნოსტიკური 3-კითხვიანი ტესტები მინიშნებებით)
- `/teacher` — **მასწავლებლის სტუდია** (კონსპექტი, 3 დონის სავარჯიშო, ტიპური შეცდომები, PDF ბეჭდვა და კოპირება)
- `/progress` — **ჩემი პროგრესი** *(Protected Route — JWT ავტორიზაციით)*: სრული CRUD (`LearningSession` და `TeacherMaterial`), ძიება/ფილტრაცია, ქულები და წოდება
- `/login` და `/register` — ავტორიზაცია და რეგისტრაცია

---

## ინსტალაცია და ლოკალურად გაშვება

```bash
npm install
cp .env.example .env
npm run dev
```

აპლიკაცია გაიხსნება მისამართზე: `http://localhost:3000`.
ლოკალურ რეჟიმში `VITE_API_URL` ცარიელია — Vite ავტომატურად აგზავნის `/api` მოთხოვნებს Back-End სერვერზე (`http://localhost:5000`).

### ტიპების შემოწმება და Production Build
```bash
npm run lint
npm run build
```

---

## საჭირო `.env` ცვლადი

| ცვლადი | აღწერა |
|---|---|
| `VITE_API_URL` | Back-End API-ის საბაზისო URL (ლოკალურად ცარიელია Vite proxy-სთვის; Vercel-ზე — Render-ის URL, ბოლო `/` გარეშე) |

---

## დეპლოიმენტი Vercel-ზე

- **Add New Project** → აირჩიეთ ეს რეპოზიტორი (`Ai-assistant-front-end`)
- **Framework Preset**: `Vite` (`vercel.json` უკვე გაწერილია SPA rewrite-ით)
- **Environment Variables**: `VITE_API_URL=<Render Back-End URL>`

---

პროექტი შექმნილია **თიბისი ტექსკოლის** პროგრამის ფარგლებში — [თიბისი განათლება](https://www.tbceducation.ge/).

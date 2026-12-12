# Yeni Ufuklar — Claude Code Rehberi

Gerçek zamanlı ülke yönetimi ve strateji oyunu. Düz JavaScript (derleme adımı yok), tarayıcıda veya Electron masaüstü uygulaması olarak çalışır.

## Komutlar

- `npm test` — birim testleri (`node --test`, Node.js 22+; ek bağımlılık gerekmez)
- `npm start` — Electron uygulamasını başlatır (`npm ci` sonrası)
- `npm run dist:win` / `npm run dist:linux` — paket üretimi (yalnızca istenirse)

## Yapı

- `index.html` — giriş noktası ve CSP. Betikler `defer` ile **şu sırayla** yüklenir: `src/data/*` → `src/core/game-config.js` → `src/core/rival-ai.js` → `src/core/save-validation.js` → `game.js` → `pwa.js`. Yeni bir `src/` dosyası eklenirse hem `index.html` sırasına hem `package.json > build.files` kapsamına uyduğundan emin olun.
- `game.js` — ana oyun döngüsü ve arayüz mantığı.
- `src/core/` — yapılandırma, rakip yapay zekâsı, kayıt doğrulama.
- `src/data/` — ülke, proje, araştırma, bölge ve olay verileri.
- `main.cjs` / `preload.cjs` — Electron ana süreç ve IPC köprüsü (kayıt/yükleme, slot 1–3).
- `tests/unit/`, `tests/fixtures/` — testler ve örnek kayıtlar.
- `.github/workflows/` — CI (build, release, dependency audit).

## Genel kurallar (tüm oturumlar ve ajanlar için)

1. **Git:** Kullanıcı açıkça istemedikçe `git commit`, `git push`, `git merge`, `git rebase`, `git reset --hard` veya dal silme yapılmaz.
2. **Gizli bilgi:** API anahtarı, token, parola veya sertifika hiçbir dosyaya yazılmaz; `.env*` dosyaları okunmaz. `~/.claude/settings.json` ve `apiKeyHelper` ayarlarına dokunulmaz.
3. **Electron güvenliği:** `webPreferences` içindeki `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, `webSecurity: true` gevşetilmez. `index.html` içindeki CSP genişletilmez. IPC yüzeyi (`preload.cjs`) yalnızca game-architect + code-auditor onayıyla değişir.
4. **Kayıt uyumluluğu:** Kayıt formatı (`version: 1`) değişirse geriye dönük yükleme ve `src/core/save-validation.js` güncellenmeli, `tests/fixtures/save-v1.json` ile test edilmelidir.
5. **Bağımlılık:** Yeni paket eklemek kullanıcı onayı gerektirir. `package.json > overrides` güvenlik amaçlıdır; kaldırılmaz.
6. **Raporlama:** Tüm raporlar Türkçe yazılır.

## AI ajan ekibi

Ekip üç sağlayıcının modelini kullanır; tüm modeller Arena Coding Router (`ANTHROPIC_BASE_URL`) üzerinden, Claude Code'un yerel özel ajan sistemiyle (`model:` alanı) çağrılır. Ajanlar birbirine doğrudan mesaj göndermez. GPT ve Gemini ajanları kendilerini Claude olarak tanıtmaz.

**Koordinatör ve hakem ayrımı:**
- **Koordinatör — ana oturum (`claude-opus-5-5`):** ajanları çağırır, çıktıları aralarında taşır, sonuçları toplar ve kullanıcıya raporlar. Teknik kararları kendisi vermez; hakemin kararını uygular.
- **Hakem — `game-architect` (`gpt-6-astra`):** planı hazırlar ve nihai teknik kararı (bulgulara kabul/ret/ertele) verir. Salt okunurdur.
- Kullanıcı her zaman son sözü söyler; birleştirme ve commit kullanıcıdadır.

| Ajan | Sağlayıcı / Model | Rol | Yazma yetkisi | İzolasyon |
|---|---|---|---|---|
| (ana oturum) | Anthropic / `claude-opus-5-5` | Koordinatör (karar vermez) | — | — |
| `game-architect` | OpenAI / `gpt-6-astra` | Baş mimar, planlayıcı, nihai teknik hakem | Yok (salt okunur; araçlar: Read, Bash) | — |
| `game-developer` | Anthropic / `claude-opus-5-5` | Oyun geliştirici; plan uygulanabilirlik incelemesi | `game.js`, `src/`, `index.html`, `styles.css` (+ onaylı ise `main.cjs`, `preload.cjs`, `service-worker.js`, `pwa.js`, `manifest.webmanifest`) | `worktree` |
| `gpt-reviewer` | OpenAI / `gpt-6-astra` | Gemini testlerinin ve Opus kodunun çapraz incelemesi (planı incelemez) | Yok (salt okunur) | — |
| `qa-tester` | Google / `gemini-4-carbon` | QA test uzmanı | Yalnızca `tests/` | `worktree` |
| `code-auditor` | Google / `gemini-4-carbon` | Plan risk/test edilebilirlik incelemesi; bağımsız güvenlik + doğruluk denetimi | Yok (salt okunur) | — |

### Çapraz inceleme akışı

Her modelin çıktısı en az bir başka sağlayıcının modeli tarafından incelenir; hiçbir model kendi çıktısını incelemez.

1. **Plan** — `game-architect` (GPT) uygulama planını çıkarır.
2. **Plan incelemesi (paralel)** — `code-auditor` (Gemini) risk ve test edilebilirlik, `game-developer` (Opus, dosya yazmadan) uygulanabilirlik açısından inceler. `gpt-reviewer` planı incelemez (aynı model). `game-architect` (GPT) planı kesinleştirir.
3. **Uygulama (paralel, ayrı worktree'ler)** — `game-developer` (Opus) kodu kendi worktree'sinde yazar; `qa-tester` (Gemini) testleri plandan, koda bakmadan kendi worktree'sinde yazar.
4. **Çapraz inceleme (paralel)** — `gpt-reviewer` (GPT) Opus'un kodunu ve Gemini'nin testlerini, `code-auditor` (Gemini) Opus'un kodunu güvenlik/doğruluk açısından inceler (`git -C <worktree-yolu> diff`).
5. **Hakemlik** — `game-architect` (GPT) bulgulara kabul/ret/ertele kararı verir; gerekirse düzeltme turu (en fazla 2 tur).
6. **Son rapor** — ana oturum (Opus, koordinatör) hakem kararını ve sonuçları Türkçe özetler. Birleştirme ve commit kullanıcıdadır.

### Model doğrulama

Bir görevin hangi modellerle çalıştığı `claude -p --output-format json ...` çıktısındaki `modelUsage` alanından doğrulanır; burada her model kimliği ayrı satır olarak görünmelidir. Her ajan raporunun ilk satırında kendi ajan adını ve model kimliğini yazar (bu öz beyan tek başına kanıt sayılmaz).

### Bilinen sınırlamalar

- Doğrulama Arena yönlendiricisi düzeyindedir: istenen kimlikle yanıt alındığı görülür, arka uç sağlayıcı bağımsız olarak kanıtlanamaz.
- Claude Code `gpt-6-astra` ve `gemini-4-carbon` için `unrecognized_model` uyarısı verir: maliyet tahminleri ve otomatik bağlam özetleme eşikleri güvenilir değildir.
- GPT ve Gemini ajanlarına `effort` alanı eklenmez.
- Arena API'nin doğrudan betikle çağrılması (token kullanan ayrı orkestrasyon) bu projede kullanılmaz.

### Paralel çalışma ve çakışma önleme

- Yazan ajanlar (`game-developer`, `qa-tester`) `isolation: worktree` ile her çağrıda ayrı bir git worktree'sinde çalışır; yazma alanları da ayrıdır (oyun kodu ↔ `tests/`).
- Salt okunur ajanlar (`game-architect`, `gpt-reviewer`, `code-auditor`) dosya yazmadığından her zaman paralel çalışabilir.
- Worktree mevcut commit'ten (HEAD) oluşur; ana ağaçtaki commit edilmemiş değişiklikleri görmez. Değişiklik yapılmazsa worktree otomatik temizlenir; yapılırsa yolu ve dalı ajan sonucunda bildirilir.
- Aynı dosyayı değiştiren iki görev paralel çalıştırılmaz; sıraya konur.
- `.claude/worktrees/` git tarafından yok sayılır.

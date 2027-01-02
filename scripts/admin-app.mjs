// SAYT + ADMIN SAHIFASI. Admin alohida yig'iladi va dist/boshqaruv.html bo'lib saytga qo'shiladi (umumiy xarita fayllari ikki marta yozilmaydi).
// Uni faqat kompyuter ilovasi ochadi (desktop/preload.cjs). Telefon ilovasi (apk) uchun bu ishlatilmaydi: u yerda admin umuman yo'q.
import { build } from 'vite';
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
process.env.BUILD_ID ??= Date.now().toString(36); // ikkala yig'ma bitta versiya
delete process.env.VITE_ADMIN; await build();
process.env.VITE_ADMIN = 'app'; await build();
cpSync('dist-admin/assets', 'dist/assets', { recursive: true });
writeFileSync('dist/boshqaruv.html', readFileSync('dist-admin/index.html'));

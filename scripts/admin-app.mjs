// Kompyuter ilovasi uchun admin oynasini yig'adi: dist-admin → desktop/app (Windows'da ham ishlaydi)
import { build } from 'vite';
import { cpSync, rmSync } from 'node:fs';
process.env.VITE_ADMIN = 'app';
await build();
rmSync('desktop/app', { recursive: true, force: true });
cpSync('dist-admin', 'desktop/app', { recursive: true });

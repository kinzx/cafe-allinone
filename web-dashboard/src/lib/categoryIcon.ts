import {
  CakeSlice,
  Coffee,
  Croissant,
  CupSoda,
  LucideIcon,
  Utensils,
} from 'lucide-react';

export function getCategoryIcon(categoryName?: string | null): LucideIcon {
  const n = (categoryName ?? '').toLowerCase();

  if (
    n.includes('dessert') ||
    n.includes('cake') ||
    n.includes('kue') ||
    n.includes('sweet') ||
    n.includes('ice cream') ||
    n.includes('es krim') ||
    n.includes('gelato') ||
    n.includes('puding')
  ) {
    return CakeSlice;
  }

  if (
    n.includes('snack') ||
    n.includes('pastry') ||
    n.includes('croissant') ||
    n.includes('roti') ||
    n.includes('bread') ||
    n.includes('cemilan') ||
    n.includes('goreng') ||
    n.includes('fries') ||
    n.includes('bakery')
  ) {
    return Croissant;
  }

  if (
    n.includes('makan') ||
    n.includes('food') ||
    n.includes('nasi') ||
    n.includes('rice') ||
    n.includes('mie') ||
    n.includes('noodle') ||
    n.includes('pasta') ||
    n.includes('burger') ||
    n.includes('main') ||
    n.includes('heavy') ||
    n.includes('berat') ||
    n.includes('meal')
  ) {
    return Utensils;
  }

  if (
    n.includes('non-kopi') ||
    n.includes('non kopi') ||
    n.includes('minum') ||
    n.includes('drink') ||
    n.includes('beverage') ||
    n.includes('teh') ||
    n.includes('tea') ||
    n.includes('matcha') ||
    n.includes('juice') ||
    n.includes('jus') ||
    n.includes('soda') ||
    n.includes('mocktail') ||
    n.includes('milk') ||
    n.includes('susu') ||
    n.includes('coklat') ||
    n.includes('chocolate')
  ) {
    return CupSoda;
  }

  if (
    n.includes('kopi') ||
    n.includes('coffee') ||
    n.includes('espresso') ||
    n.includes('latte')
  ) {
    return Coffee;
  }

  return Coffee;
}

export async function fileToCompactDataUrl(
  file: File,
  maxSize = 480,
  quality = 0.82,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan gambar'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

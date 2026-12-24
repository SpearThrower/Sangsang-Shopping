/* ============================================================
   상상 쇼핑 — js/detail-image.js
   동적 상세 설명 캔버스(IS.renderDynamicDetail) · 가상 브랜드 아이덴티티(IS.brandIdentityOf)
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

/* v13: 어떤 파일과도 매칭되지 않는 동적/임의 상품은 상품 대표 사진·카테고리·스펙으로
   오프스크린 캔버스 상세 이미지를 즉시 렌더링해 detailImg가 절대 비지 않게 보장합니다. */
const detailCanvasCache = new Map();

function drawCoverImage(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return false;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale, sh = h / scale;
  const sx = (iw - sw) / 2, sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  return true;
}

/* v23: 가상 브랜드 아이덴티티(로고 모노그램·한/영 워드마크·브랜드 무드) — 동적 상세 캔버스·상세 렌더러 공용 */
const BRAND_INITIAL = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];

const BRAND_MEDIAL = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];

const BRAND_FINAL = ['', 'k', 'k', 'ks', 'n', 'nj', 'nh', 't', 'l', 'lk', 'lm', 'lb', 'ls', 'lt', 'lp', 'lh', 'm', 'p', 'ps', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];

const BRAND_CATEGORY_MOOD = {
  '테크': { en: 'TECH LAB', moods: ['정밀한 기술', '도시적인 미니멀', '스마트한 일상'], palette: ['#4f46e5', '#c7d2fe'] },
  '가전': { en: 'HOME APPLIANCE', moods: ['깨끗한 성능', '집을 위한 기술', '효율적인 리빙'], palette: ['#2563eb', '#bfdbfe'] },
  '패션': { en: 'FASHION HOUSE', moods: ['담백한 실루엣', '도시적인 무드', '데일리 컨템포러리'], palette: ['#111827', '#e5e7eb'] },
  '식품': { en: 'GOURMET SELECT', moods: ['정직한 원료', '산지의 신선함', '한 끼의 품격'], palette: ['#b45309', '#fde68a'] },
  '리빙': { en: 'LIVING ATELIER', moods: ['차분한 공간', '일상의 온도', '간결한 생활'], palette: ['#0f766e', '#ccfbf1'] },
  '부티크': { en: 'MAISON BOUTIQUE', moods: ['장인의 손끝', '오래된 우아함', '아틀리에의 디테일'], palette: ['#1c1c1f', '#c8a253'] },
  '고메': { en: 'MAISON GOURMET', moods: ['미식의 기준', '최상급 원료', '테이블의 품격'], palette: ['#7c2d12', '#f5d0a9'] },
  '테크·오디오': { en: 'ATELIER SOUND', moods: ['청음의 미학', '정교한 사운드', '아날로그 감성'], palette: ['#334155', '#facc15'] },
};

function brandSeedHash(s) {
  let h = 2166136261;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function romanizeKoreanBrand(text) {
  let out = '';
  for (const ch of String(text || '')) {
    const code = ch.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) {
      const c = code - 0xAC00;
      out += BRAND_INITIAL[Math.floor(c / 588)] + BRAND_MEDIAL[Math.floor((c % 588) / 28)] + BRAND_FINAL[c % 28];
    } else if (/[A-Za-z0-9]/.test(ch)) out += ch;
    else if (/\s/.test(ch)) out += ' ';
  }
  return out.trim().split(/\s+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('');
}

function brandIdentityOf(product) {
  const brand = String((product && product.brand) || '상상 브랜드').trim();
  const category = (product && product.category) || '리빙';
  const meta = BRAND_CATEGORY_MOOD[category] || BRAND_CATEGORY_MOOD['리빙'];
  const seed = brandSeedHash(`${brand}|${category}`);
  const given = (product && Array.isArray(product.palette) ? product.palette : []).filter((c) => typeof c === 'string' && c.charAt(0) === '#');
  const palette = given.concat(meta.palette).slice(0, 2);
  const mood = meta.moods[seed % meta.moods.length];
  const first = Array.from(brand)[0] || 'S';
  const hasHangul = /[가-힣]/.test(brand);
  const monogram = (/[가-힣]/.test(first) || hasHangul) ? first : brand.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || 'S';
  const roman = romanizeKoreanBrand(brand);
  const brandEn = (!hasHangul && /^[\x20-\x7e]+$/.test(brand)) ? brand : (roman || 'SANGSANG').toUpperCase();
  const lastCh = Array.from(brand).pop() || '';
  const lastCode = lastCh.charCodeAt(0);
  const particle = (lastCode >= 0xAC00 && lastCode <= 0xD7A3) ? (((lastCode - 0xAC00) % 28) ? '은' : '는') : '은';
  const story = `${brand}${particle} '${mood}'의 감성을 담은 가상 ${category} 브랜드입니다.`;
  return { brand, brandEn, monogram, category, categoryEn: meta.en, mood, palette, story };
}

if (window.IS) window.IS.brandIdentityOf = brandIdentityOf;

function buildDynamicDetailImage(product) {
  const key = `${product.id}|${product.photo || product.img || product.imgWide || ''}`;
  if (detailCanvasCache.has(key)) return detailCanvasCache.get(key);
  const promise = new Promise((resolve) => {
    const W = 700, H = 1840;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const pal = Array.isArray(product.palette) && product.palette.length >= 2 ? product.palette : ['#4f46e5', '#e0e7ff'];
    const firstOffer = (product.offers && product.offers[0]) || null;
    const plat = firstOffer ? PLATFORMS[firstOffer.pid] : null;
    const accent = (plat && plat.color) || pal[0] || '#4f46e5';
    const accentDark = (plat && plat.dark) || '#111827';
    const bid = brandIdentityOf(product);
    const bpal = bid.palette;
    const finish = (photoOk) => {
      try {
        ctx.textBaseline = 'alphabetic';
        /* 배경 */
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
        const grad = ctx.createLinearGradient(0, 0, W, 300);
        grad.addColorStop(0, accent); grad.addColorStop(1, accentDark);
        ctx.fillStyle = grad; ctx.fillRect(0, 0, W, 300);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.beginPath(); ctx.arc(620, 40, 180, 0, Math.PI * 2); ctx.fill();
        /* 상단 라벨 */
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = '900 22px "Pretendard Variable", Arial, sans-serif';
        ctx.fillText('DETAIL PAGE', 44, 62);
        const catLabel = `${product.category || '상품'} · ${plat ? plat.name : '상상 쇼핑'}`;
        ctx.font = '800 22px "Pretendard Variable", Arial, sans-serif';
        const cw = ctx.measureText(catLabel).width + 36;
        ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(44, 82, cw, 42);
        ctx.fillStyle = '#ffffff'; ctx.fillText(catLabel, 62, 111);
        ctx.font = '800 26px "Pretendard Variable", Arial, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(bid.brand, 44, 170);
        const brandW = ctx.measureText(bid.brand).width;
        ctx.font = '800 15px "Pretendard Variable", Arial, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.84)';
        ctx.fillText(`${bid.brandEn} · ${bid.categoryEn}`, 44 + brandW + 12, 169);
        /* v23: 가상 브랜드 로고 엠블럼(모노그램 배지) */
        const emX = W - 44 - 68, emY = 30;
        const emGrad = ctx.createLinearGradient(emX, emY, emX + 68, emY + 68);
        emGrad.addColorStop(0, bpal[0]); emGrad.addColorStop(1, bpal[bpal.length - 1]);
        ctx.fillStyle = emGrad;
        ctx.beginPath(); ctx.roundRect(emX, emY, 68, 68, 16); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(emX + 4, emY + 4, 60, 60, 13); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '900 34px "Pretendard Variable", Arial, sans-serif';
        ctx.fillText(bid.monogram, emX + 34, emY + 36);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.font = '900 40px "Pretendard Variable", Arial, sans-serif';
        const lines1 = [];
        let ln = '';
        for (const ch of Array.from(String(product.name || ''))) {
          if (ctx.measureText(ln + ch).width > W - 88 && ln) { lines1.push(ln); ln = ch; } else ln += ch;
          if (lines1.length >= 2) break;
        }
        if (ln && lines1.length < 2) lines1.push(ln);
        lines1.forEach((t, i) => ctx.fillText(t, 44, 222 + i * 48));
        ctx.font = '600 22px "Pretendard Variable", Arial, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.86)';
        ctx.fillText(String(product.tagline || '').slice(0, 34), 44, 290);
        /* 상품 사진 */
        if (photoOk) {
          drawCoverImage(ctx, canvas._photoImg, 0, 320, W, 700);
        } else {
          const g2 = ctx.createLinearGradient(0, 320, W, 1020);
          g2.addColorStop(0, pal[1] || '#e0e7ff'); g2.addColorStop(1, pal[0] || '#4f46e5');
          ctx.fillStyle = g2; ctx.fillRect(0, 320, W, 700);
          ctx.fillStyle = 'rgba(17,24,39,0.55)'; ctx.font = '900 40px "Pretendard Variable", Arial, sans-serif';
          ctx.fillText(product.name || '상품', 44, 680);
        }
        /* v23: 브랜드 무드 밴드 — 가상 브랜드 팔레트 그라데이션 + 모노그램 + 무드·스토리 */
        const moodGrad = ctx.createLinearGradient(0, 1020, W, 1084);
        moodGrad.addColorStop(0, bpal[0]); moodGrad.addColorStop(1, bpal[bpal.length - 1]);
        ctx.fillStyle = moodGrad; ctx.fillRect(0, 1020, W, 64);
        ctx.fillStyle = 'rgba(255,255,255,0.24)'; ctx.beginPath(); ctx.roundRect(36, 1034, 36, 36, 9); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '900 22px "Pretendard Variable", Arial, sans-serif';
        ctx.fillText(bid.monogram, 54, 1053);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.font = '800 18px "Pretendard Variable", Arial, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`${bid.brandEn} — ${bid.mood}`, 84, 1044);
        ctx.font = '600 13px "Pretendard Variable", Arial, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.86)';
        ctx.fillText(bid.story.slice(0, 46), 84, 1066);
        bpal.forEach((c, i) => {
          ctx.beginPath(); ctx.arc(W - 44 - (bpal.length - 1 - i) * 24, 1052, 8, 0, Math.PI * 2);
          ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
        });
        /* 가격 박스 */
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 1084, W, 170);
        ctx.fillStyle = '#6b7280'; ctx.font = '700 22px "Pretendard Variable", Arial, sans-serif';
        ctx.fillText('판매가', 44, 1132);
        const price = firstOffer ? firstOffer.price : (product.street || product.msrp || 0);
        ctx.fillStyle = '#111827'; ctx.font = '900 54px "Pretendard Variable", Arial, sans-serif';
        ctx.fillText(`${Number(price).toLocaleString('ko-KR')}원`, 44, 1202);
        if (product.msrp && product.msrp > price) {
          ctx.fillStyle = '#9ca3af'; ctx.font = '600 24px "Pretendard Variable", Arial, sans-serif';
          ctx.fillText(`정가 ${Number(product.msrp).toLocaleString('ko-KR')}원`, 44, 1240);
        }
        /* 카테고리·스펙 포인트 */
        let y = 1300;
        ctx.fillStyle = accentDark; ctx.font = '900 30px "Pretendard Variable", Arial, sans-serif';
        ctx.fillText(product.category === '식품' ? '꼭 확인할 포인트' : '제품 포인트', 44, y);
        y += 26;
        ctx.fillStyle = accent; ctx.fillRect(44, y, 62, 6); y += 54;
        const bullets = [];
        String(product.tagline || '').split('·').forEach((t) => { if (t.trim()) bullets.push(t.trim()); });
        (Array.isArray(product.specs) ? product.specs : []).forEach((t) => bullets.push(t));
        (Array.isArray(product.tags) ? product.tags : []).filter((t) => t !== '무료배송').forEach((t) => bullets.push(t));
        [...new Set(bullets)].slice(0, 8).forEach((b) => {
          ctx.fillStyle = '#f1f5f9'; ctx.fillRect(44, y - 32, W - 88, 58);
          ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(72, y, 8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1f2937'; ctx.font = '700 25px "Pretendard Variable", Arial, sans-serif';
          ctx.fillText(String(b).slice(0, 30), 96, y + 9);
          y += 72;
          if (y > 1690) return;
        });
        ctx.fillStyle = '#9ca3af'; ctx.font = '600 19px "Pretendard Variable", Arial, sans-serif';
        ctx.fillText('본 상품은 가상 시뮬레이션입니다 · 상상 쇼핑', 44, H - 42);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      } catch (err) { resolve(''); }
    };
    const img = new Image();
    canvas._photoImg = img;
    img.onload = () => finish(!!(img.naturalWidth > 0));
    img.onerror = () => finish(false);
    img.src = product.imgWide || product.photo || product.img || IS.DEFAULT_PHOTO;
    if (img.complete && img.naturalWidth > 0) finish(true);
  });
  detailCanvasCache.set(key, promise);
  return promise;
}

/* 동적/임의 상품용 캔버스 상세 이미지 렌더러를 테스트·확장에서도 쓸 수 있게 노출 */
if (window.IS) window.IS.renderDynamicDetail = buildDynamicDetailImage;

function wireDetailDescImage(product) {
  const img = document.querySelector('#detail-layer.active [data-testid="detail-desc-img"]');
  if (!img) return;
  const swapToCanvas = () => {
    if (img.dataset.canvasFallback === '1') return;
    img.dataset.canvasFallback = '1';
    buildDynamicDetailImage(product).then((url) => {
      if (url && document.body.contains(img)) { img.src = url; img.dataset.dynamic = 'true'; }
    });
  };
  const info = IS.resolveDetailInfo ? IS.resolveDetailInfo(product) : { dynamic: false };
  if (info.dynamic) {
    img.dataset.dynamic = 'true';
    swapToCanvas();
  }
  img.addEventListener('error', swapToCanvas, { once: true });
  if (img.complete && img.naturalWidth === 0) {
    /* 이미 로드 실패한 경우(캐시/즉시 오류)에도 매칭 상세 이미지로 보충 */
    const fallback = info.src || detailImgOf(product);
    if (fallback && img.getAttribute('src') !== fallback) img.src = fallback;
    else swapToCanvas();
  }
}

/* 상품 상세 모달/판매 페이지 하단 — 카테고리별 세로형 상세 설명 이미지(assets/details/{id}.webp) */
function detailDescSectionHtml(product, opts = {}) {
  const src = detailImgOf(product);
  const isLux = !!opts.luxury;
  return `<section class="detail-desc${isLux ? ' luxury-detail-desc' : ''}" data-testid="detail-desc" data-product-id="${product.id}" data-src="${src}">
      <div class="detail-desc-head">
        <h2>${t('detail.descTitle')}</h2>
        <span class="detail-desc-badge" data-testid="detail-desc-badge">${isLux ? 'MAISON SANGSANG · ATELIER DETAIL' : 'DETAIL PAGE'}</span>
      </div>
      <p class="detail-desc-sub">${t('detail.descSub')}</p>
      <figure class="detail-desc-frame" data-testid="detail-desc-frame">
        <img src="${src}" alt="${escHtml(t('detail.descAlt', { name: product.name }))}" loading="lazy" decoding="async" data-testid="detail-desc-img">
      </figure>
    </section>`;
}

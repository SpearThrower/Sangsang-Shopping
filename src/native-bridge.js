/* ============================================================
   상상 쇼핑 — src/native-bridge.js (Phase 2 · Capacitor 네이티브 브리지)
   ------------------------------------------------------------
   · Vite 빌드 산출물(dist/)에만 포함됩니다. GitHub Pages 무빌드 루트(index.html)에는
     이 모듈이 없으므로 기존 웹 동작은 100% 그대로입니다.
   · @capacitor-community/admob · @capacitor/status-bar · @capacitor/splash-screen
     플러그인 모듈을 import(= 플러그인 등록)해 window.SangsangNative 로 노출합니다.
     클래식 스크립트(js/ads.js 등)는 이 객체를 통해 네이티브 플러그인을 호출합니다.
   · 웹 브라우저(Capacitor 비네이티브)에서는 아무 동작도 하지 않습니다.
   ============================================================ */
import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  BannerAdPosition,
  BannerAdSize,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents
} from '@capacitor-community/admob';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

const isNative = Capacitor.isNativePlatform();

/* 상태바: 앱 테마(data-theme)에 맞춰 배경색·아이콘 명암을 동기화 (라이트=흰 배경/검은 아이콘, 다크=어두운 배경/흰 아이콘) */
async function syncStatusBar() {
  if (!isNative) return;
  try {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light });
    if (Capacitor.getPlatform() === 'android') {
      try { await StatusBar.setBackgroundColor({ color: dark ? '#0b0d12' : '#ffffff' }); } catch (err) { /* Android 15+ edge-to-edge 에서는 미지원 */ }
      try { await StatusBar.setOverlaysWebView({ overlay: false }); } catch (err) { /* Android 15+ 에서는 미지원 */ }
    }
  } catch (err) {
    /* 상태바 플러그인을 지원하지 않는 환경에서도 앱은 계속 동작 */
  }
}

async function initNative() {
  await syncStatusBar();
  try {
    await AdMob.initialize();
  } catch (err) {
    console.warn('[SangsangNative] AdMob initialize 실패', err);
  }
  /* 테마가 바뀌면(설정 탭 라이트/다크 전환·시스템 테마 변경) 상태바도 따라 갱신 */
  try {
    new MutationObserver(() => { syncStatusBar(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  } catch (err) { /* noop */ }
  /* 카탈로그 로드(IS.ready)가 끝나고 첫 화면이 그려질 무렵 스플래시 숨김 */
  try {
    const ready = (window.IS && window.IS.ready) ? window.IS.ready : Promise.resolve();
    Promise.resolve(ready).catch(() => {}).then(() => {
      setTimeout(() => { SplashScreen.hide().catch(() => {}); }, 150);
    });
  } catch (err) { /* noop */ }
  return true;
}

if (isNative) {
  window.SangsangNative = {
    platform: Capacitor.getPlatform(),
    AdMob,
    BannerAdPosition,
    BannerAdSize,
    InterstitialAdPluginEvents,
    RewardAdPluginEvents,
    StatusBar,
    Style,
    SplashScreen,
    syncStatusBar,
    ready: initNative()
  };
  /* 클래식 스크립트가 먼저 실행됐더라도 네이티브 브리지 준비 후 하단 배너를 다시 그리게 함 */
  window.dispatchEvent(new CustomEvent('sangsang:native-ready'));
}

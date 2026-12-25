# 상상 쇼핑 — Android 앱 빌드·설치 가이드 (Phase 2 · Vite + Capacitor)

Phase 2에서는 라이브 GitHub Pages(무빌드 루트)를 그대로 두고, **Capacitor Android 앱용 `dist/` 빌드**와 **AdMob 테스트 광고**를 추가했다.

- 웹 루트(`index.html` · `styles.css` · `data.js` · `i18n.js` · `delivery.js` · `js/*.js`)는 **수정하지 않았다** → GitHub Pages는 v37 그대로 동작한다.
- Vite는 `dist/`만 만든다. 루트 `index.html`의 클래식 스크립트 20개는 번들하지 않고 `vite-ignore`로 원본 파일을 그대로 복사하며, Vite가 번들하는 것은 `src/native-bridge.js`(Capacitor 플러그인 ESM) 하나뿐이다.
- 빌드된 `dist/index.html`에만 `<script type="module" src="assets/index-*.js">`(네이티브 브리지)가 주입된다. 웹 브라우저에서는 이 모듈이 아무 동작도 하지 않고(`Capacitor.isNativePlatform() === false`), `js/ads.js`의 기존 모의 광고가 100% 그대로 동작한다.

## 1. 앱 구성 요약

| 항목 | 값 |
|---|---|
| appId | `com.sangsang.shopping` (임시 식별자 — 출시 전 원하면 변경: `capacitor.config.json` + `android/app/build.gradle`의 `namespace`/`applicationId` + `MainActivity.java` 패키지) |
| appName | `상상 쇼핑` |
| webDir | `dist` |
| minSdk / targetSdk / compileSdk | 26 / 37 / 37 (Capacitor 9 ± Capacitor-community/admob 9.1.2 기준) |
| Capacitor | 9.2.1 · `@capacitor/android` · `@capacitor/status-bar` 9.0.3 · `@capacitor/splash-screen` 9.0.3 · `@capacitor-community/admob` 9.1.2 |
| 빌드 도구 | Vite 8.4.6 · Node **24+** (admob v9의 `engines.node >= 24`) · JDK **21** · Gradle 9.8.2(wrapper) · Android SDK Platform 37.0 · Build-Tools 37.0.0 |
| Android 아이콘·스플래시 | `icons/icon.svg`(흰 배경 `#FFFFFF` + 딥 블루 `#0B2A6B` `ㅅ` 3개)를 `tools/android_assets.py`로 생성 → `mipmap-*/ic_launcher*.png`(적응형 전경 포함) · `drawable*/splash.png` |

## 2. 내 PC에서 빌드 — Android Studio 없이 CLI

준비물: Node 24 이상, JDK 21, Android SDK(command-line tools + `platforms;android-37.0` + `build-tools;37.0.0`).
Android Studio가 설치돼 있다면 Android SDK와 JDK 21이 함께 들어 있으니 그대로 쓰면 된다. 환경 변수:

```bash
export ANDROID_HOME="$HOME/Android/Sdk"     # macOS: ~/Library/Android/sdk
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export JAVA_HOME=/path/to/jdk-21
```

빌드:

```bash
cd Sangsang-Shopping
npm install                 # node_modules/ · dist/ 는 .gitignore 대상
npm run android:sync        # = npm run build (vite build → dist/) + npx cap sync android
cd android
./gradlew assembleDebug     # Windows: gradlew.bat assembleDebug
```

- 성공 시 APK: **`android/app/build/outputs/apk/debug/app-debug.apk`** (약 43MB, 서명 없이 디버그 키로 자동 서명)
- 메모리가 4GB 이하인 환경에서 Gradle 데몬이 죽으면(`hs_err_pid*.log` — Out of Memory):
  ```bash
  ./gradlew assembleDebug --no-daemon --max-workers=1 \
    -Dorg.gradle.jvmargs="-Xmx1024m -XX:MaxMetaspaceSize=384m"
  ```
  (`android/gradle.properties`도 기본 `-Xmx1024m`로 낮춰 두었다. GitHub Actions·8GB 이상 PC에서는 기본값이어도 된다.)

Android Studio로 열기: `npm run android:open` (= `npx cap open android`) → Gradle Sync 후 Run ▶.

## 3. 실기기에 설치 (디버그 APK)

1. 폰 **설정 → 휴대전화 정보 → 소프트웨어 정보 → 빌드번호 7번 탭**(개발자 옵션 켬) → **USB 디버깅** 켬
2. USB로 연결 후:
   ```bash
   adb install -r android/app/build/outputs/apk/debug/app-debug.apk
   ```
   또는 APK 파일을 폰으로 복사해 파일 관리자에서 열어 "출처를 알 수 없는 앱 설치" 허용 후 설치.
3. 첫 화면에서 배송지 등록 모달(기존 웹과 동일), 상단 하단 탭바 위에 **Google 테스트 배너 광고**가 뜨면 AdMob 연동 성공.
4. 테스트 확인 포인트:
   - **배너**: 하단 탭바 위(52dp 여백)에 "Test Ad" 배너 표시
   - **전면 광고**: 결제 완료 → 배송 추적 전환 시(180초 쿨타임) 테스트 전면 광고 → 닫기 X 후 배송 추적 진입
   - **보상형 광고**: 배송 "다음 구간 (광고) →" · 비밀 15% 쿠폰 · 배송 20배속 · 야근 출근 → 테스트 보상형 영상 → **끝까지 시청(Rewarded 콜백)한 경우에만 보상 지급**, 중간에 닫으면 미지급 토스트
   - 로드 실패(오프라인 등) 시 크래시 없이 기존 모의 광고 모달로 폴백
   - 다크 모드 전환 시 상태바 배경·아이콘 명암 자동 전환

## 4. GitHub Actions 1클릭 APK (Android Studio 설치 없이 · 선택)

이번 PR에는 워크플로 파일을 포함하지 못했다(Pickle GitHub 연결의 App 권한에 `workflows` 쓰기 권한이 없어 push가 거부됨 — 사용자가 GitHub Actions 권한을 켜거나 GitHub 웹에서 직접 추가해야 한다).
GitHub 웹에서 `.github/workflows/android-build.yml` 파일을 새로 만들고 아래 내용을 그대로 붙여넣으면 **Actions 탭 → "Build Android Debug APK" → Run workflow** 로 APK를 받을 수 있다(Artifacts의 `sangsang-shopping-debug-apk`).

```yaml
name: Build Android Debug APK
on:
  workflow_dispatch:
permissions:
  contents: read
jobs:
  build-debug-apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '24'
          cache: 'npm'
      - uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '21'
      - uses: android-actions/setup-android@v3
      - run: sdkmanager "platform-tools" "platforms;android-37.0" "build-tools;37.0.0"
      - run: npm ci
      - run: npm run build
      - run: npx cap sync android
      - name: Build debug APK
        working-directory: android
        run: ./gradlew assembleDebug --no-daemon --max-workers=1 -Dorg.gradle.jvmargs="-Xmx1536m -XX:MaxMetaspaceSize=512m"
      - uses: actions/upload-artifact@v4
        with:
          name: sangsang-shopping-debug-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
```

- `workflow_dispatch` 전용이며, 파일이 `main`에 있어야 Actions 탭과 `gh workflow run`에 나타난다.
- ubuntu-latest의 JDK 21·Android SDK를 사용하고 `npm ci → npm run build → npx cap sync android → ./gradlew assembleDebug`를 실행한다.

## 5. AdMob 테스트 광고 구조 (지금 상태)

지금은 **Google 공식 테스트 ID**만 사용하므로 실제 수익·정책 위반 위험이 없다.

| 위치 | 값 |
|---|---|
| `js/ads.js` `AD_CONFIG` (출시 전 교체할 **한 곳**) | `appId: ca-app-pub-3940256099942544~3347511713`<br>`banner: ca-app-pub-3940256099942544/6300978111`<br>`interstitial: ca-app-pub-3940256099942544/1033173712`<br>`rewarded: ca-app-pub-3940256099942544/5224354917`<br>`testing: true` |
| `android/app/src/main/AndroidManifest.xml` | `<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="@string/admob_app_id" />` |
| `android/app/src/main/res/values/strings.xml` | `admob_app_id` = 위 테스트 App ID |
| `app-ads.txt` (루트, 주석 템플릿) | 정식 pub-ID 발급 후 주석 해제 |

동작 분기(`js/ads.js`):

```js
function isNativeAdmob() {
  const cap = window.Capacitor;
  return !!(cap && cap.isNativePlatform && cap.isNativePlatform()
            && window.SangsangNative && window.SangsangNative.AdMob);
}
```

- **웹 브라우저**: `isNativeAdmob() === false` → 기존 모의 광고(인피드/스폰서/하단/보상형 5초/전면) 그대로.
- **Capacitor Android**: `src/native-bridge.js`가 `window.SangsangNative`(AdMob·StatusBar·SplashScreen + enum)를 노출 → `showBanner` · `prepareInterstitial→showInterstitial` · `prepareRewardVideoAd→showRewardVideoAd` 호출.
- 보상 지급은 `RewardAdPluginEvents.Rewarded` 이벤트(또는 `showRewardVideoAd`가 반환한 보상 item)가 실제로 발생한 경우에만 `applyReward()`를 호출한다. 취소·미시청은 보상 없음, 로드/표시 실패는 모의 모달로 폴백.

## 6. 출시 직전에 실제 AdMob ID로 전환

1. [AdMob 콘솔](https://admob.google.com) → 앱 추가(Android, `com.sangsang.shopping` 또는 최종 appId) → 앱 ID(`ca-app-pub-…~…`)와 광고 단위 3종(배너·전면·보상형, `ca-app-pub-…/…`) 발급.
2. `js/ads.js`의 `AD_CONFIG` 값 4개를 실제 ID로 교체하고 `testing: false`로 변경.
3. `android/app/src/main/res/values/strings.xml`의 `admob_app_id`를 실제 앱 ID로 교체.
4. `app-ads.txt`의 주석을 풀고 `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`에 실제 게시자 ID를 넣는다(도메인 루트 `https://spearthrower.github.io/Sangsang-Shopping/app-ads.txt`가 이미 서빙됨). AdMob 콘솔의 app-ads.txt 검증은 몇 시간~며칠 걸릴 수 있다.
5. `npm run android:sync` → APK 재빌드.
6. (권장) 실제 ID 사용 시 테스트 기기 등록: `AdMob.initialize({ initializeForTesting: true, testingDevices: ['<기기 광고 ID>'] })`로 잠시 바꿔 검증하거나 AdMob 콘솔의 테스트 기기 설정 사용.

## 7. Play Store 출시에 남은 사용자 작업 (Phase 2 범위 밖)

- **Google Play 개발자 계정**: 1회 **$25** 가입(신분증·주소 확인).
- **릴리스 서명 키**: 지금 APK는 디버그 서명이다. 출시용 keystore 생성 후 `android/app/build.gradle`에 `signingConfigs.release` 추가 → `./gradlew bundleRelease`로 **`.aab`** 업로드(Play는 AAB 필수).
  ```bash
  keytool -genkeypair -v -keystore sangsang-release.jks -alias sangsang -keyalg RSA -keysize 2048 -validity 10000
  ```
  keystore·비밀번호는 절대 저장소에 커밋하지 말고 로컬/비밀 저장소에 보관.
- **스토어 등록 정보**: 앱 이름 `상상 쇼핑`, 설명, 스크린샷(폰 2장 이상), 512×512 아이콘(`icons/icon-512.png`), 기능 그래픽(1024×500).
- **개인정보처리방침 URL**: 앱 내 설정 탭에 기재된 내용을 웹 페이지로도 공개(AdMob·AD_ID 수집 고지 포함). Play Console **데이터 보안** 양식에서 광고 ID·대략적 위치(광고 SDK) 수집을 신고.
- **콘텐츠 등급 설문**, **앱 액세스 권한 설명** (심사용 계정 불필요 — 비로그인 앱), **광고 포함** 체크.
- 앱 내 모든 상품·가격·배송은 가상 시뮬레이션이라는 점을 스토어 설명과 첫 화면에서 명확히 유지.
- `com.sangsang.shopping`은 임시 식별자이므로 출시 전 최종 appId 확정(이미 Play에 업로드한 뒤에는 변경 불가).

## 8. 자주 쓰는 명령

```bash
npm run build            # vite build → dist/
npx cap sync android     # dist/ → android/app/src/main/assets/public 복사 + 플러그인 갱신
npx cap open android     # Android Studio에서 열기
cd android && ./gradlew assembleDebug
python3 tools/android_assets.py   # 아이콘·스플래시 재생성 (잘못될 경우 이전 커밋에서 되돌리기)
python3 tests/test_catalog.py     # 기존 웹 데이터·아키텍처 테스트 (178 checks)
```

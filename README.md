# 작은 루틴

운동, 보컬, 피아노처럼 미루기 쉬운 연습을 아주 작은 행동 단위로 쪼개서 실행하게 돕는 로컬 저장형 루틴 앱입니다. 웹 PWA로도 열 수 있고, Android APK로도 설치할 수 있게 구성되어 있습니다.

## Android 앱 설치

빌드된 디버그 APK는 아래 경로에 있습니다.

```text
C:\Users\ech97\Documents\루틴개발\small-routine-debug.apk
```

휴대폰에 설치하려면 APK 파일을 안드로이드 기기로 옮긴 뒤 실행하세요. 처음 설치할 때는 Android 설정에서 해당 파일 앱 또는 브라우저에 대해 `출처를 알 수 없는 앱 설치` 권한을 허용해야 할 수 있습니다.

이 APK는 개발용 디버그 빌드입니다. Play Store 배포나 장기 사용용 릴리스 APK를 만들려면 별도의 릴리스 서명 키로 다시 빌드해야 합니다.

## Android 앱 다시 빌드

Android 프로젝트는 `android` 폴더에 있습니다. 로컬에 Gradle, JDK 17, Android SDK가 잡혀 있으면 아래 명령으로 APK를 다시 만들 수 있습니다.

```powershell
gradle -p android :app:assembleDebug
```

빌드 결과는 아래에 생성됩니다.

```text
android\app\build\outputs\apk\debug\app-debug.apk
```

웹 파일을 수정한 뒤 Android 앱에 반영하려면 루트의 정적 파일을 `android/app/src/main/assets/www`로 다시 복사하고 빌드해야 합니다.

## 웹/PWA 실행

정적 웹 앱으로 확인하려면 로컬 서버를 실행합니다.

```powershell
node server.js
```

브라우저에서 아래 주소를 엽니다.

```text
http://127.0.0.1:4173/
```

현재 요청에 따라 서버는 실행 중이지 않습니다.

## 주요 기능

- 오늘 루틴 대시보드와 실행 모드
- 보컬, 운동, 피아노 프리셋과 빠른 루틴 만들기
- 최소/기본/확장 버전으로 루틴 쪼개기
- 우선순위 P1/P2/P3 지정과 정렬
- 수동 순서 변경, 실행 시간순 정렬
- 모바일 좌우 스와이프 탭 이동
- 주간 리뷰, 부분 완료, 건너뜀, 메모
- IndexedDB 우선 저장, 실패 시 localStorage fallback

## 데이터

데이터는 서버로 전송되지 않고 기기 로컬에 저장됩니다. Android 앱에서는 WebView 내부 저장소에 저장되고, 웹/PWA에서는 브라우저 저장소에 저장됩니다.

## 배포 메모

- `small-routine-debug.apk`는 바로 설치 테스트용입니다.
- 다른 사람에게 배포하려면 릴리스 서명 APK 또는 AAB를 만들어야 합니다.
- Play Store 등록까지 하려면 앱 이름, 아이콘, 개인정보처리방침, 서명 키, 스토어 설명이 추가로 필요합니다.

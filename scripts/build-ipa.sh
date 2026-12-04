#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
IOS="$ROOT/ios"
BUILD="$IOS/build"
SCHEME="HesabKitab"
ARCHIVE="$BUILD/$SCHEME.xcarchive"
IPA="$BUILD/$SCHEME.ipa"

cd "$ROOT"

if [[ "${1:-}" == "--prebuild" || ! -d "$IOS" ]]; then
  pnpm exec expo prebuild --platform ios --clean
fi

if grep -Eq '^EXPO_PUBLIC_API_URL=.*(localhost|127\.0\.0\.1|192\.168\.|//10\.)' .env 2>/dev/null; then
  echo "warning: EXPO_PUBLIC_API_URL in .env points to a local address; the phone won't reach it." >&2
fi

cd "$IOS"
pod install

rm -rf "$ARCHIVE" "$BUILD/Payload" "$IPA"
xcodebuild \
  -workspace "$SCHEME.xcworkspace" \
  -scheme "$SCHEME" \
  -configuration Release \
  -sdk iphoneos \
  -destination 'generic/platform=iOS' \
  -archivePath "$ARCHIVE" \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" \
  archive | { command -v xcbeautify >/dev/null && xcbeautify || grep -E 'error:|\*\* ARCHIVE'; }

mkdir -p "$BUILD/Payload"
cp -R "$ARCHIVE/Products/Applications/$SCHEME.app" "$BUILD/Payload/"
(cd "$BUILD" && zip -qr "$SCHEME.ipa" Payload)
rm -rf "$BUILD/Payload"

echo "Built: $IPA ($(du -h "$IPA" | cut -f1))"

#!/bin/sh
# Archives the Safari (macOS) app and uploads it to App Store Connect for TestFlight / review.
# Needs Xcode signed in (Settings → Accounts) with an Apple Account on the Upstrat Lab AB team.
# Usage: sh scripts/safari-release.sh            archive + upload
#        sh scripts/safari-release.sh --no-upload  archive + export a signed .pkg into safari/release
set -e
cd "$(dirname "$0")/.."
TEAM=7A8M3VBA7Q
rsync -a --delete --exclude .DS_Store manifest.json background content popup options lib safari/extension/
mkdir -p safari/extension/icons
cp icons/icon16.png icons/icon48.png icons/icon128.png safari/extension/icons/
# Files downloaded or unzipped on this Mac carry com.apple.quarantine, which App Store Connect rejects (ITMS-91109)
xattr -dr com.apple.quarantine "safari/Cookie Away" safari/extension 2>/dev/null || true
version=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' manifest.json)
build=$(date +%Y%m%d%H%M)   # must grow with every upload
archive="safari/release/Cookie Away $version ($build).xcarchive"
xcodebuild -project "safari/Cookie Away/Cookie Away.xcodeproj" -scheme "Cookie Away" \
  -configuration Release -destination 'generic/platform=macOS' -archivePath "$archive" \
  MARKETING_VERSION="$version" CURRENT_PROJECT_VERSION="$build" \
  DEVELOPMENT_TEAM=$TEAM CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates -quiet archive
dest=upload; [ "$1" = "--no-upload" ] && dest=export
cat > safari/release/export.plist <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>$dest</string>
  <key>teamID</key><string>$TEAM</string>
  <key>signingStyle</key><string>automatic</string>
</dict></plist>
PLIST
xcodebuild -exportArchive -archivePath "$archive" -exportOptionsPlist safari/release/export.plist \
  -exportPath safari/release -allowProvisioningUpdates
echo "Cookie Away $version (build $build): $dest done"

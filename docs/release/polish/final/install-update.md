# Install the polish build over the existing app (keep progress)

ZIPs: `/tmp/PlantDex-ios-xcode-polish-b635b7b6.zip` (Xcode), `/tmp/PlantDexTest-polish-b635b7b6.zip` (web TEST, `start-iphone-test.command`).
1. Unzip, `open ios/App/App.xcodeproj`, let packages resolve.
2. Keep the SAME bundle id (`online.plantdex.app`) and the SAME Team, select your iPhone, press **Run**: it replaces the app in place.
3. Do NOT delete the app: signed-out progress lives in WKWebView storage for `capacitor://localhost`. Signed in, progress syncs to the TEST project.
4. First launch: Home shows the objective key above the nav; Scan shows the camera tile first.

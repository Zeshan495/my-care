#!/usr/bin/env bash
# ---------------------------------------------------------------------------
#  My Care — push to GitHub, let GitHub Actions build the APK, download it.
#  Run this from inside the unzipped MyCare folder on your Mac:
#      cd ~/Downloads/MyCare && ./push_to_github.sh
# ---------------------------------------------------------------------------
set -uo pipefail

REPO_NAME="${REPO_NAME:-my-care}"
DEST_DIR="${DEST_DIR:-/Users/zeshanhaider}"
APK_NAME="MyCare.apk"

pink()  { printf "\033[1;35m%s\033[0m\n" "$*"; }
green() { printf "\033[1;32m%s\033[0m\n" "$*"; }
yellow(){ printf "\033[1;33m%s\033[0m\n" "$*"; }
red()   { printf "\033[1;31m%s\033[0m\n" "$*"; }
step()  { echo; pink "💗 $*"; }
die()   { red "✖ $*"; exit 1; }

cd "$(dirname "$0")" || die "Could not enter the project folder."
[ -f "capacitor.config.json" ] || die "Please run this script from inside the MyCare folder."

step "Checking tools…"
command -v git >/dev/null 2>&1 || die "git is not installed. Install Xcode Command Line Tools: xcode-select --install"
command -v gh  >/dev/null 2>&1 || die "GitHub CLI (gh) is not installed. Install it with: brew install gh"
if ! gh auth status >/dev/null 2>&1; then
  yellow "You are not logged in to GitHub CLI. Starting login…"
  gh auth login || die "GitHub login failed."
fi
GH_USER="$(gh api user --jq .login 2>/dev/null)"
[ -n "$GH_USER" ] || die "Could not read your GitHub username (gh api user)."
green "✔ Logged in to GitHub as $GH_USER"

# make sure the gradle wrapper stays executable
chmod +x android/gradlew 2>/dev/null || true
chmod +x push_to_github.sh 2>/dev/null || true

step "Preparing the git repository…"
if [ ! -d .git ]; then
  git init -q
  green "✔ Created a new git repository"
fi
git checkout -q -B main
git config user.name  >/dev/null 2>&1 || git config user.name  "$GH_USER"
git config user.email >/dev/null 2>&1 || git config user.email "$GH_USER@users.noreply.github.com"
git add -A
git update-index --chmod=+x android/gradlew >/dev/null 2>&1 || true
if git diff --cached --quiet; then
  yellow "Nothing new to commit — pushing what is already committed."
else
  git commit -q -m "My Care — pregnancy companion app" && green "✔ Changes committed"
fi
# Need at least one commit
git rev-parse HEAD >/dev/null 2>&1 || git commit -q --allow-empty -m "My Care — initial commit"

step "Pushing to GitHub ($GH_USER/$REPO_NAME)…"
if gh repo view "$GH_USER/$REPO_NAME" >/dev/null 2>&1; then
  yellow "Repository $GH_USER/$REPO_NAME already exists — pushing to it."
  REMOTE_URL="https://github.com/$GH_USER/$REPO_NAME.git"
  if git remote get-url origin >/dev/null 2>&1; then
    git remote set-url origin "$REMOTE_URL"
  else
    git remote add origin "$REMOTE_URL"
  fi
  gh auth setup-git >/dev/null 2>&1 || true
  git push -u origin main --force-with-lease || git push -u origin main || die "git push failed."
else
  gh auth setup-git >/dev/null 2>&1 || true
  git remote remove origin >/dev/null 2>&1 || true
  gh repo create "$REPO_NAME" --public --source=. --remote=origin --push \
    --description "My Care — a warm pregnancy companion app for Android" || die "Could not create the GitHub repository."
fi
green "✔ Code is on GitHub: https://github.com/$GH_USER/$REPO_NAME"

step "Waiting for GitHub Actions to start the APK build…"
HEAD_SHA="$(git rev-parse HEAD)"
RUN_ID=""
for i in $(seq 1 30); do
  RUN_ID="$(gh run list --repo "$GH_USER/$REPO_NAME" --workflow build-apk.yml --limit 10 \
            --json databaseId,headSha --jq ".[] | select(.headSha==\"$HEAD_SHA\") | .databaseId" 2>/dev/null | head -n1)"
  [ -n "$RUN_ID" ] && break
  sleep 5
done
if [ -z "$RUN_ID" ]; then
  yellow "No run found for this commit yet — starting one manually…"
  gh workflow run build-apk.yml --repo "$GH_USER/$REPO_NAME" --ref main >/dev/null 2>&1 || true
  sleep 8
  RUN_ID="$(gh run list --repo "$GH_USER/$REPO_NAME" --workflow build-apk.yml --limit 1 --json databaseId --jq '.[0].databaseId' 2>/dev/null)"
fi
[ -n "$RUN_ID" ] || die "Could not find the build. Open https://github.com/$GH_USER/$REPO_NAME/actions to check."
green "✔ Build started (run $RUN_ID). This usually takes 4–8 minutes. ☕"
echo "   Live view: https://github.com/$GH_USER/$REPO_NAME/actions/runs/$RUN_ID"

step "Watching the build…"
if ! gh run watch "$RUN_ID" --repo "$GH_USER/$REPO_NAME" --exit-status --interval 15; then
  red "✖ The build failed. Showing the end of the log:"
  gh run view "$RUN_ID" --repo "$GH_USER/$REPO_NAME" --log-failed 2>/dev/null | tail -n 60
  die "Build failed — see https://github.com/$GH_USER/$REPO_NAME/actions/runs/$RUN_ID"
fi
green "✔ Build finished successfully!"

step "Downloading $APK_NAME to $DEST_DIR…"
mkdir -p "$DEST_DIR"
rm -f "$DEST_DIR/$APK_NAME"
TAG="$(gh release list --repo "$GH_USER/$REPO_NAME" --limit 1 --json tagName --jq '.[0].tagName' 2>/dev/null)"
OK=0
if [ -n "$TAG" ]; then
  for i in 1 2 3; do
    if gh release download "$TAG" --repo "$GH_USER/$REPO_NAME" --pattern "$APK_NAME" --dir "$DEST_DIR" --clobber 2>/dev/null; then OK=1; break; fi
    sleep 5
  done
fi
if [ "$OK" -ne 1 ]; then
  yellow "Release download didn't work — trying the build artifact instead…"
  TMP="$(mktemp -d)"
  if gh run download "$RUN_ID" --repo "$GH_USER/$REPO_NAME" --name MyCare-apk --dir "$TMP"; then
    cp "$TMP/$APK_NAME" "$DEST_DIR/$APK_NAME" && OK=1
  fi
  rm -rf "$TMP"
fi
[ "$OK" -eq 1 ] && [ -f "$DEST_DIR/$APK_NAME" ] || die "Could not download the APK. Get it from https://github.com/$GH_USER/$REPO_NAME/releases"

echo
green "🎉  All done!  Your app is here:"
echo
echo "      $DEST_DIR/$APK_NAME   ($(du -h "$DEST_DIR/$APK_NAME" | cut -f1))"
echo
pink "📱  Next: send MyCare.apk to your phone (AirDrop to a computer, Google Drive, email, WhatsApp to yourself, or USB),"
pink "    tap it on the phone, allow \"Install unknown apps\" when asked, and open My Care. 💗"
echo "    Download page for the phone: https://github.com/$GH_USER/$REPO_NAME/releases/latest"
command -v open >/dev/null 2>&1 && open -R "$DEST_DIR/$APK_NAME" 2>/dev/null || true

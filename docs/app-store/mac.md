# Aula on the Mac App Store

Aula ships under `com.luumlabs.aula` on macOS. The [iPhone and iPad companion](listing.md) has a separate App Store record and release history. Both apps are free. An external AI service can charge the student for usage.

## Screenshots and previews

The [gallery workflow](../../scripts/dev/appstore/README.md) produces seven 2880 × 1800 screenshots and a 1920 × 1080 preview in each language. The Qwen4-35B-A3B slide describes a local server connection. The Mac App Store package does not install that model.

## Building the store package

Use macOS with Xcode, a matching Mac App Store provisioning profile, an Apple Distribution identity and a Mac Installer Distribution identity in Keychain. Keep the profile, signing keys and App Review contact details outside the repository. Choose a new build number for each upload.

```sh
npm ci
npm run typecheck
npm test
native/tsnet/build.sh
export AULA_MAS_PROFILE="/absolute/path/to/Aula.provisionprofile"
export AULA_MAS_BUILD=17
npm run dist:mas
```

The universal package is in `release/mas-store/mas-universal/Aula.pkg` unless you set `AULA_MAS_OUT`. Verify both architectures with `lipo -archs`, run `codesign --verify --deep --strict` on the app and check the installer with `pkgutil --check-signature`. Upload through Transporter or Xcode's delivery tools. Test the distribution build through TestFlight. After packaging, run `npm run build` before recording a mobile demo or running the ordinary desktop build locally. The normal build restores the standard renderer in `out/`.

## Store-specific behavior

- The [MAS runtime](https://www.electronjs.org/docs/latest/tutorial/mac-app-store-submission-guide) runs inside Apple's sandbox. Course data lives in the app container. Export courses before switching from a direct installation. Existing data in the direct installation's Application Support folder stays there.
- Apple handles updates. The store edition disables login item registration, headless startup, donation links, external executable downloads, terminal agents and the bundled model installer. Students can configure API keys or connect compatible model servers already running on their computer.
- The tutor shows AI recipients before sending study material. The main process rechecks consent per recipient for the current session. Paired devices keep their own consent.
- Network access supports AI providers, study sites and optional pairing. Import and export use files selected by the student. See [Privacy](../PRIVACY.md).

## App Review

Use the onboarding options to skip AI and school sign-in and open the sample course. Verify the current reviewer contact, app privacy answers, age rating, supported regions, zero price and release mode in App Store Connect. Check the processing state of every screenshot and optional preview, select the processed build, then submit and read back the submission status. The App Store package is independent of the notarized GitHub DMG and its update feed.

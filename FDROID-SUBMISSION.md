# Request for packaging: Unfallstudio (in development)

- Name: Unfallstudio (In Entwicklung)
- Application ID: de.maik.unfallstudio
- Source: https://github.com/shizo7-blip/unfallstudio
- Source commit: 177cc81b168496e33a2214d91acba258bcb35a53
- Android source directory: fdroid
- License: GPL-3.0-or-later (root LICENSE)
- Version: 4.3-dev, versionCode 40300
- Upstream maintainer: @shizo7-blip; submitted at the upstream owner's request.

Unfallstudio is a German-language tool for planning and schematically animating accident scenarios over a user-supplied map image. It supports metric vehicle routes and speed zones, a driver view, notes and photos, and optional official building/aerial data from Brandenburg. This is a development version, clearly marked in the UI and rendered exports. It is not an automatic forensic reconstruction tool.

The app uses Android WebView and platform APIs. No third-party runtime SDKs, Google Play Services, Firebase, tracking or ads. Vehicle/person/animal graphics are local schematic drawings. Old internal vehicle identifiers are retained for project compatibility; manufacturer photos are removed. The visible development mark is informational and imposes no additional GPL restrictions.

Project data remains local unless the user exports/shares it. INTERNET is used for optional official Brandenburg data services. File access uses Android's system document picker. No private accident projects, photos, signing keys or prebuilt APKs are in the source repository.

Build: full OpenJDK 17, Android SDK 35, Build Tools 35.0.0, Gradle 8.9, AGP 8.7.3. Run `cd fdroid && ./gradlew --no-daemon assembleRelease`. A local release build passed; Web tests passed. Metadata was formatted and passed fdroid lint with fdroidserver and the official categories configuration. No F-Droid buildserver or physical Android-device test has been performed. Please review the development release for inclusion; acceptance is not assumed.

## Proposed build metadata

```yaml
Categories:
  - Graphics
License: GPL-3.0-or-later
AuthorName: Unfallstudio contributors
SourceCode: https://github.com/shizo7-blip/unfallstudio
IssueTracker: https://github.com/shizo7-blip/unfallstudio/issues

Name: Unfallstudio (In Entwicklung)
Summary: Unfallszenen auf Karten planen und schematisch animieren
Description: |-
  Entwicklungsfassung mit sichtbarer Kennzeichnung. Eigene Kartenbilder laden,
  maßstäbliche Fahrzeugwege, Geschwindigkeiten, Kameraperspektiven, Fotos und
  Notizen bearbeiten. Projekte lokal als JSON speichern. Amtliche Gebäude-
  und Luftbilddaten aus Brandenburg können optional online abgerufen werden.

  Eingaben und Ergebnisse prüfen. Keine automatische gutachterliche
  Unfallrekonstruktion. Keine Werbung und keine Telemetrie.

RepoType: git
Repo: https://github.com/shizo7-blip/unfallstudio.git

Builds:
  - versionName: 4.3-dev
    versionCode: 40300
    commit: 177cc81b168496e33a2214d91acba258bcb35a53
    subdir: fdroid
    gradle:
      - yes

AutoUpdateMode: None
UpdateCheckMode: None
CurrentVersion: 4.3-dev
CurrentVersionCode: 40300
```

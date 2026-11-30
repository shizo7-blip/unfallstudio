# F-Droid update: Unfallstudio 4.8-dev (IN DEVELOPMENT)

Existing request: https://gitlab.com/fdroid/rfp/-/work_items/4882
Application ID: de.maik.unfallstudio
Version: 4.8-dev / versionCode 40800
Source commit: 76e5d79650df427bc534248b2743b1e3009dbe6b
Android project subdirectory: fdroid
License: GPL-3.0-or-later

This updates the existing inclusion request; the app is not yet in the F-Droid catalogue. Please review this unrestricted development build, not the separate 30-day trial (which is not included in this repository).

Changes since 4.3: playback controls/timeline below the map, improved vehicle visibility, original generic detailed drawings (including estate), automatic curve heading preserved after positional waypoint edits, playback/export speed 0.25x to 8x, optional schematic lateral-push illustration. The development mark remains in UI and exports. This is not a forensic physics reconstruction.

Android release build passed locally. 194 Web tests passed on the identical runtime assets; source APK asset equality and signing verified. No physical Android-device or F-Droid buildserver validation. F-Droid builds/signs independently. No private project data, photographs, credentials, signing keys, prebuilt APKs or time-limit code are included.

Build: OpenJDK 17, Android SDK 35, Build Tools 35.0.0, Gradle 8.9, AGP 8.7.3.
Run cd fdroid && ./gradlew --no-daemon assembleRelease

Pinned metadata:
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
  - versionName: 4.8-dev
    versionCode: 40800
    commit: 76e5d79650df427bc534248b2743b1e3009dbe6b
    subdir: fdroid
    gradle:
      - yes
AutoUpdateMode: None
UpdateCheckMode: None
CurrentVersion: 4.8-dev
CurrentVersionCode: 40800
```

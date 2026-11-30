# Unfallstudio 4.8-dev – IN ENTWICKLUNG

Unfallszenen auf einem eigenen Kartenbild planen und schematisch animieren. Dies ist eine Entwicklungsfassung. Eingaben und Ergebnisse müssen geprüft werden; keine automatische gutachterliche Unfallrekonstruktion.

## Benutzung

Die vollständige Anleitung liegt unter `app/src/main/assets/www/handbook.html` (im Browser öffnen) und `handbook.md`. In der App: **Anleitung** oben rechts. Beginne mit „Der einfache Einstieg“ und stelle vor der Geschwindigkeitsberechnung den Maßstab ein. Projekte regelmäßig als JSON sichern.

## Android aus Quellcode bauen

Voraussetzungen: vollständiges OpenJDK 17, Android SDK Platform 35, Android Build Tools 35.0.0, Internet für den ersten Bezug der freien Bauwerkzeuge. `JAVA_HOME` und `ANDROID_HOME` setzen. Keine proprietären Laufzeitbibliotheken erforderlich.

Linux/macOS: `chmod +x gradlew` und `./gradlew --no-daemon assembleRelease`.
Windows: `gradlew.bat --no-daemon assembleRelease`.

Ausgabe: `app/build/outputs/apk/release/app-release-unsigned.apk`. Für die Installation mit einem eigenen Android-Signierschlüssel signieren; Schlüssel niemals veröffentlichen. F-Droid baut und signiert selbst. AGP 8.7.3, Gradle 8.9, minSdk 26 (Android 8), target/compileSdk 35. VersionCode 40800, VersionName 4.8-dev.

## Veröffentlichung bei F-Droid

Die vorbereitete Metadatendatei liegt unter `metadata/de.maik.unfallstudio.yml`. Antrag #4882 im F-Droid-RFP ist offen; aktualisiert für diese Entwicklungsfassung. Das Paket enthält den fertigen Quellstand, keine Zusage einer Aufnahme.

1. Den Inhalt dieses Quellcode-Verzeichnisses im öffentlichen Quellrepository `https://github.com/shizo7-blip/unfallstudio` veröffentlichen. Vorher vorhandene Dateien auf notwendige Migration prüfen; keine privaten Projekte übernehmen.
2. Den veröffentlichten Stand mit `v4.8-dev` taggen und von einem frischen Checkout bauen. Der Tag muss genau diesen Quellcode enthalten. Ein Tag wurde durch die Paketvorbereitung nicht angelegt.
3. Metadaten gegen den tatsächlich veröffentlichten Repositorypfad und Tag prüfen. Bei Veröffentlichung in einem Unterordner `subdir` ergänzen.
4. Mit aktuellem fdroidserver `fdroid lint de.maik.unfallstudio` und `fdroid build de.maik.unfallstudio:40800` ausführen. Diese F-Droid-Serverprüfung ist hier nicht ausgeführt.
5. Danach Aufnahme über den offiziellen F-Droid-Einreichungsweg beantragen.

Automatische Updates sind für diese Entwicklungsfassung ausgeschaltet. Das Wasserzeichen kennzeichnet App und Bild-/Animationsexporte; es ist ein Hinweis und keine zusätzliche Lizenzbeschränkung.

## Datenschutz und Berechtigungen

Projekte, Fotos und Notizen bleiben lokal, bis der Nutzer sie selbst exportiert/teilt. Keine Telemetrie, Werbung, Anmeldung oder eingebauten Cloud-Speicher. INTERNET wird ausschließlich für die optionalen amtlichen Brandenburg-Abfragen benötigt. Dateien werden über den Android-Systemdialog geöffnet/gespeichert; keine allgemeine Speicherberechtigung. Benutzergewählte externe Links öffnen im Browser. Beim Wechsel zwischen unterschiedlich signierten APKs vorher JSON-Projekte sichern.

## Lizenz und Herkunft

GPL-3.0-or-later, siehe LICENSE und THIRD_PARTY_NOTICES.md. Eigene schematische Fahrzeug-/Personen-/Tierzeichnungen und App-Symbole. Keine Herstellerfotos. Historische Fahrzeug-Typkennungen bleiben zum Lesen alter Projektdateien erhalten. Private Unfallakten, Kartenbilder, Fotos, Schlüssel und vorgebaute App-Binärdateien gehören nicht zum Quellcode.

## Kleine Quellcodeprüfung

Mit Node.js 18 oder neuer: `node --test tests/*.test.cjs`. Die Tests prüfen Hilfeseiten und Entwicklungswasserzeichen. Der Android-Build prüft die native Übersetzung. Ein Gerätetest bleibt vor einer Veröffentlichung erforderlich.

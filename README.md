# Unfallstudio – IN ENTWICKLUNG

Version 4.8-dev / Android versionCode 40800. Unfallszenen auf eigenen Kartenbildern planen und schematisch animieren. Lokale Projektdateien, maßstäbliche Fahrwege, Geschwindigkeiten, Fahreransicht, Fotos/Notizen und optional amtliche Brandenburg-Daten. Keine Werbung und keine Telemetrie.

**Entwicklungsfassung:** Eingaben und Ergebnisse prüfen. Keine automatische gutachterliche Unfallrekonstruktion. App und Exporte sind entsprechend gekennzeichnet.

## Android bauen

Vollständiger Java-/Web-Quellcode unter [fdroid/](fdroid/). OpenJDK 17, Android SDK 35 / Build Tools 35.0.0; danach `cd fdroid` und `./gradlew --no-daemon assembleRelease`. Details, Datenschutz und Werkzeugversionen: [Bauanleitung](fdroid/README.md). APK-Ausgabe: `fdroid/app/build/outputs/apk/release/app-release-unsigned.apk`.

## Bedienung

[Schritt-für-Schritt-Anleitung](handbook.html), offline in der App über „Anleitung“ erreichbar. Vor einem Update wichtige Projekte als JSON-Datei sichern.

## F-Droid

Die Aufnahme wird vorbereitet und ist noch nicht bestätigt. Bei Verwendung der enthaltenen Build-Metadaten muss `subdir: fdroid` angegeben und `commit` auf den geprüften öffentlichen Quellcommit gesetzt werden. Die vorliegende Fassung ist ausdrücklich in Entwicklung.

## Lizenz

GPL-3.0-or-later, siehe [LICENSE](LICENSE). Eigene schematische Zeichnungen; keine Herstellerfotos. Weitere Hinweise: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Das Entwicklungswasserzeichen ist ein Hinweis, keine zusätzliche Lizenzbeschränkung. Dieses Repository enthält keine privaten Unfallprojektdateien und keine Signierschlüssel.

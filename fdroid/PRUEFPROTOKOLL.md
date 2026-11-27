# Prüfprotokoll 4.3-dev

Stand: 26.11.2026. Entwicklungsfassung.

- Android Release vollständig aus dem mitgelieferten Java-/Web-Quellcode mit Gradle 8.9 / AGP 8.7.3 gebaut: erfolgreich.
- 146 bestehende und ergänzte Webtests: bestanden.
- Zusätzlich eigene Fahrzeugzeichnungen, alte Typkennungen, Maßstabsdarstellung und ausbleibende Rasterbildabhängigkeiten geprüft: bestanden.
- Anleitung im Browser über die App geöffnet, Inhaltsverzeichnis und Sprungmarke zu Geschwindigkeiten betätigt: erfolgreich.
- Alle internen Inhaltsverzeichnis-Ziele vorhanden; 21 Hauptkapitel, Offline-Hilfe ohne externe Ressourcen.
- Wasserzeichen für Karte und Fahreransicht samt unveränderter Zeichenargumente geprüft.
- Signierte APK: Android-Signatur v2/v3 und ZIP-Ausrichtung geprüft. Signatur entspricht der bisherigen Version 4.2.
- Alle ausgelieferten Webdateien in der APK bytegleich mit dem Quellverzeichnis geprüft.
- Quellpaket enthält keine privaten Projektdateien, Fotos, Kartenbilder oder Signierschlüssel.

Grenzen: Kein physisches Android-Testgerät verfügbar. Systemdateidialoge und Videoformate müssen vor öffentlicher Freigabe auf einem Gerät geprüft werden. fdroidserver-Aufnahmeprüfung und Bau auf einem F-Droid-Server nicht ausgeführt. Öffentlicher Quellcode/Tag und Einreichung stehen noch aus; siehe README.md.

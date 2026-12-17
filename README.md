# Budget-Sankey 1.1.0 für Yuvomi

[Modulordner für die GitHub-Installation](https://github.com/aquaneno/yuvomi-sankey-budget/tree/main/budget-sankey) · [ZIP von GitHub herunterladen](https://github.com/aquaneno/yuvomi-sankey-budget/archive/refs/heads/main.zip)

Als Admin unter Einstellungen → Module → Eigenes Modul hinzufügen das ZIP unverändert hochladen, anschließend Budget-Sankey aktivieren. Mitglieder benötigen Leserechte für Budget und Budget-Sankey. Voraussetzung für den Web-Upload sind MODULES_ALLOW_WEB_INSTALL=true und ein beschreibbarer, dauerhaft eingebundener Modulordner. Alternativ den Ordner budget-sankey in das als /app/modules eingebundene Verzeichnis kopieren. Keine zusätzlichen Container, Schlüssel oder externen Bibliotheken erforderlich.

## Drei Stufen ab Version 1.1.0

Unter **Gliederung** stehen neben den bisherigen Ansichten zwei neue Optionen zur Wahl.

- **3 Stufen · Ausgaben** zeigt Einnahmen → Ausgabenkategorien → Unterkategorien. Beispielsweise verzweigt Wohnen in Miete und Strom.
- **3 Stufen · Einnahmen** zeigt Unterkategorien → Einnahmekategorien → Ausgaben.

Die Unterkategorien stehen gruppiert neben der zugehörigen Hauptkategorie. Buchungen ohne Zuordnung erscheinen unter „Ohne Unterkategorie“. Überschuss und Fehlbetrag erhalten keine künstlichen Unterkategorien. Auf kleinen Bildschirmen lässt sich die Grafik seitlich verschieben. Die aufklappbare Liste zeigt alle Namen vollständig.

Zum Aktualisieren denselben Modulordner oder das neue ZIP auswählen, das Ersetzen bestätigen und das Modul erneut aktivieren.

## Auswertung

Der Startmonat richtet sich nach dem Gerät. Im persönlichen Budgetmodus zwischen eigener Ansicht und Haushalt wechseln. Das Diagramm zeigt links positive und rechts negative Buchungen des Monats, jeweils nach Betrag sortiert. Die Mitte bündelt alle Geldflüsse. Eine Zuordnung bestimmter Einnahmen zu einzelnen Ausgaben lässt sich daraus nicht ableiten. Überschuss bzw. Fehlbetrag sind rechnerische Ausgleichsbeträge. Der Saldo ist die Monatsdifferenz, kein Kontostand.

Unter Gliederung auf Unterkategorien wechseln oder unten eine Kategorie aufklappen. Dort stehen alle Namen ungekürzt. Sparbuchungen erscheinen unter ihrer gespeicherten Kategorie. Umbuchungen bleiben auch bei einem einzelnen Konto außen vor. Erwartete Zahlungen einschließlich der von Yuvomi projizierten Abos sind optional. Nicht verknüpfte Buchungen verwenden die Haushaltswährung. Unterschiedliche Währungen erscheinen getrennt, ohne Umrechnung.

Aktualisieren liest die Daten neu. Bei leerer Ansicht Monat, Konto, Währung und Berechtigungen prüfen. Der Server bestimmt sichtbare Buchungen und maskiert private Details. Nur GET über die Yuvomi-Sitzung, keine eigene Datenhaltung. Yuvomi kann beim Monatsabruf selbst wiederkehrende Buchungen erzeugen.

Entwickelt anhand von Yuvomi 2.100.0. Für den Funktionstest einen bekannten Monat mit derselben Ansicht und Währung im Budget vergleichen, dann erwartete Zahlungen zuschalten und die Unterkategorien prüfen.


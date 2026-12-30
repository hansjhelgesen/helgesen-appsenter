# Helgesen Appsenter 2.0 – separat test

Kun test-v2/-mappen er ny. Eksisterende Appsenter, andre apper og databaser er uendret. Fireknapps panel åpner valgt, eksisterende app i et innebygd vindu ved trykk; ingen forhåndslasting, ingen Firebase-kode og ingen håndtering av innloggingsopplysninger. Retur ber brukeren lagre eventuelle endringer. Skjermvåken-funksjon er aktiv kun når panelet er synlig og slått på; enheten kan avslå forespørselen. Testens manifest har egen identitet og scope. Ingen betalt tjeneste. Simulert JavaScript-test bestått. Faktisk iPhone, Firebase-innlogging i innebygd vindu, varsling og kamera/deling må verifiseres før produksjonsbruk. Ikke erstatt gamle appikoner i testperioden; test først med lesing av data. Lokale bilder og aktive arbeidsøkter kan være isolert til den opprinnelige installasjonen.


## Test 2.1

Felles sikkerhetskopiknapp. Fire isolerte, lesebaserte Firebase-klienter bruker eksisterende innloggingssesjon dersom tilgjengelig i Appsenter. Henter serverbekreftede data og bygger fire JSON-filer på eksisterende Helgesen-backup-format. Ingen databaseoppdateringer eller innloggingsopplysninger i Appsenter. Lokale Drift-endringer som ikke er synkronisert blokkerer Drift-kopi; kun bilder tilgjengelige i Appsenterets lokale lagring inkluderes. Separate installasjoner kan ha egne bilder. Del alle fire via systemets delingsmeny dersom støttet, ellers separate nedlastinger; ingen fredagsvarsling ennå. Syntaks og simulert test av fire datatyper, deling, delvis feil, retry og konflikt med usynkronisert Drift bestått. Live Firebase- og iPhone-innlogging/deling må testes.

## Test 2.2
Hvis Firebase-sesjonen ikke er tilgjengelig i backup-leseren, kan brukeren koble til én gang direkte i sikkerhetskopipanelet. Standard Firebase Auth håndterer innlogging og sesjon; passordet sendes aldri til forelder eller lagres av Appsenter-koden. Allerede klargjorte filer beholdes mens innlogging pågår. Eksisterende apper, databaser og konfigurasjon er uendret. Faktisk iPhone-innlogging og sesjonsvarighet må verifiseres.

# Postavljanje online

Četiri računa i oko pola sata. Supabase i Resend imaju besplatnu razinu, Cloudflare Workers stoji od 5 $ mjesečno, a AI (Anthropic) se plaća po korištenju, za pilot u centima. Redoslijed je bitan samo utoliko što zadnji korak (webhook) treba adresu aplikacije.

## 1. Baza: Supabase

Ovdje se čuvaju zajednice, objave, primljeni mailovi i zahtjevi. Aplikacija se na bazu spaja isključivo s poslužitelja, običnim Postgres spojem; Supabase API, `anon` ključ i `service_role` ključ ne koriste se i ne treba ih nigdje upisivati.

### 1.1 Napravi projekt

1. Otvori [supabase.com](https://supabase.com) → **Start your project** i prijavi se (može GitHub računom).
2. **New project**, pa ispuni:
   - **Name**: `visenda`
   - **Database Password**: klikni **Generate a password** i **odmah ga spremi** (npr. u upravitelj lozinki). Prikazuje se samo jednom. Ako ga izgubiš, postavi novi u *Project Settings → Database → Database password → Reset*.
   - **Region**: **Central EU (Frankfurt)** — najbliže Hrvatskoj, pa je baza brža.
   - **Plan**: Free.
3. **Create new project**. Priprema traje oko minutu.

### 1.2 Kopiraj connection string

1. U projektu klikni **Connect** (gumb pri vrhu stranice).
2. Odaberi **Transaction pooler**. Dobiješ niz oblika:

   ```
   postgresql://postgres.abcdefghijklmnop:[YOUR-PASSWORD]@aws-1-eu-central-1.pooler.supabase.com:6543/postgres
   ```

3. `[YOUR-PASSWORD]` (zajedno s uglatim zagradama) zamijeni lozinkom iz koraka 1.1. To je `DATABASE_URL`.

**Zašto baš Transaction pooler, a ne Direct connection:** izravni spoj (`db.<ref>.supabase.co:5432`) na besplatnom planu radi samo preko IPv6, a većina kućnih mreža spaja se preko IPv4; spoj bi pucao s „network is unreachable". Pooler je dostupan preko IPv4 na svim planovima. Uz to, aplikacija pri svakom zahtjevu otvara kratkotrajne spojeve, a upravo za to pooler služi (aplikacija zato koristi `prepare: false`, što transakcijski način traži).

**Ako lozinka sadrži posebne znakove** (`@ : / ? # [ ] %` i slično), u nizu ih treba zamijeniti kodom: `@` → `%40`, `:` → `%3A`, `/` → `%2F`, `#` → `%23`, `%` → `%25`. Jednostavnije je generiranu lozinku ostaviti kakva jest ili postaviti novu bez tih znakova.

### 1.3 Isprobaj spoj sa svog računala

U mapi projekta napravi datoteku `.env.local` s jednim retkom (niz obavezno u navodnicima):

```bash
DATABASE_URL="postgresql://postgres.abcdefghijklmnop:lozinka@aws-1-eu-central-1.pooler.supabase.com:6543/postgres"
```

pa pokreni:

```bash
pnpm db:migrate
```

Ispis **„Migracije su primijenjene."** znači da spoj radi i da su tablice napravljene. Provjeri ih u Supabaseu pod **Table Editor**: trebaju postojati `communities`, `items`, `messages`, `community_requests` i `sender_rules`.

Ako želiš lokalno raditi s ugrađenom bazom umjesto sa Supabaseom, samo obriši ili zakomentiraj redak `DATABASE_URL`.

### 1.4 Česte greške

| Poruka | Uzrok i rješenje |
|---|---|
| `password authentication failed` | Kriva lozinka ili neizmijenjen `[YOUR-PASSWORD]`. Ako je lozinka s posebnim znakovima, kodiraj ih (1.2) ili postavi novu. |
| `network is unreachable` / `ENETUNREACH` | Koristiš izravni spoj na IPv6. Uzmi **Transaction pooler** (port 6543). |
| `Tenant or user not found` | Korisničko ime mora biti `postgres.<oznaka-projekta>`, a ne samo `postgres`. Kopiraj niz ponovno iz **Connect**. |
| `prepared statement ... already exists` | Nedostaje `prepare: false`. Aplikacija ga postavlja sama; javlja se ako spajaš nekim drugim alatom. |
| Spoj radi, a onda prestane | Besplatni projekt pauzira se nakon 7 dana bez ijednog upita na bazu. U Supabaseu klikni **Resume project**; podaci ostaju. Dok aplikacija radi na Cloudflareu, zakazani posao to sprječava. |

### 1.5 Što dalje

`DATABASE_URL` ostaje u `.env.local`. Naredba `pnpm cf:objavi` (korak 4) iz njega poveže bazu s Cloudflareom i primijeni migracije.

**Besplatni plan:** 500 MB baze i bez automatskih sigurnosnih kopija. Za Visendu je 500 MB i više nego dovoljno (tekst objava), ali kopije napravi sam prije širenja: *Database → Backups* nudi preuzimanje, ili lokalno `pg_dump "$DATABASE_URL" > kopija.sql`.

## 2. AI za čitanje mailova: Anthropic ili Gemini

Na console.anthropic.com napravi API ključ: `ANTHROPIC_API_KEY`. Jedna okružnica stoji djelić centa. Bez ključa aplikacija radi, ali mailove čita jednostavnim pravilima, što za stvarne okružnice nije dovoljno pouzdano.

Zadani model je `claude-haiku-5-5` (`LLM_MODEL`). Ako želiš drugi, provjeri točan naziv u Anthropicovoj dokumentaciji.

**Alternativa: Gemini.** Ključ napraviš u Google AI Studiju (aistudio.google.com → Get API key) i upišeš kao `GEMINI_API_KEY`. Besplatni sloj ne traži karticu, ali ima ograničenje brzine i Google u njemu smije koristiti poslani sadržaj za poboljšanje svojih proizvoda, pa ga nemoj koristiti za tuđe okružnice (npr. FSB) bez dopuštenja. Plaćeni sloj to ne radi. Zadani model je `gemini-3.6-flash` (`GEMINI_MODEL`); ako Google javi da model ne postoji, u AI Studiju pogledaj trenutni naziv.

Ako su postavljena oba ključa, `LLM_PROVIDER=gemini` ili `LLM_PROVIDER=anthropic` odlučuje koji se koristi. Na stranici /admin piše koji je aktivan.

## 3. Mail: Resend

Registriraj se **e-mail adresom na koju želiš primati zahtjeve za nove zajednice** (to će biti `ADMIN_EMAIL`): bez vlastite domene Resend šalje samo na adresu vlasnika računa.

1. **API Keys → Create**: `RESEND_API_KEY`.
2. **Emails → Receiving**: zapiši svoju domenu oblika `<nešto>.resend.app`. Svaka adresa na toj domeni stiže u sustav; odaberi jednu, npr. `objavi@<nešto>.resend.app`. To je `INBOUND_ADDRESS`.
3. Webhook dodaješ u koraku 5, kad znaš adresu aplikacije.

## 4. Hosting: Cloudflare

Aplikacija radi na Cloudflare Workersu. Postavke su u `cloudflare.config.ts`, a tajne vrijednosti u `.env.local` na tvom računalu i, šifrirano, na Cloudflareu. Potreban je Node 22.19 ili noviji.

### 4.1 Prva objava

U mapi projekta:

```bash
pnpm install
pnpm cf auth login
pnpm cf:objavi
```

Prijavi se računom na kojem je domena visenda.eu. `pnpm cf:objavi` zatim sam:

1. provjeri ima li `.env.local` sve obavezne vrijednosti: `DATABASE_URL`, `APP_SECRET`, `ADMIN_PASSWORD`, `ANTHROPIC_API_KEY`, `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `INBOUND_ADDRESS`, `ADMIN_EMAIL`;
2. primijeni migracije baze;
3. poveže Supabase s Cloudflareom (Hyperdrive) i oznaku veze upiše u `cloudflare.hyperdrive.json`. Oznaka nije tajna: spremi je u git;
4. složi izdanje i objavi ga zajedno s tajnim vrijednostima.

Neobavezne vrijednosti (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAILS`, `FORWARDER_EMAILS`, `RESEND_FROM` i druge iz `.env.example`) šalje ako postoje. `APP_URL` je upisan u `cloudflare.config.ts`.

Provjera: na adresi koju naredba ispiše (`https://visenda.<račun>.workers.dev`) otvori `/api/health`. Mora pisati `"ok":true`, `"posluzitelj":"cloudflare"` i `"izvlacenje":"ai"`.

### 4.2 Plan

Besplatni Workers dopušta 10 ms procesora po zahtjevu, a stranica zajednice u lokalnom mjerenju troši oko 19 ms. Zato prije spajanja domene uključi **Workers Paid** (od 5 $ mjesečno): *Workers & Pages → Plans*.

### 4.3 Domena

Prvo u **DNS → Records** obriši zapise za `visenda.eu` i `www` koji vode na Netlify (vrsta A, AAAA ili CNAME). **Zapise MX i TXT ne diraj**: o njima ovisi mail.

Zatim *Workers & Pages → visenda → Settings → Domains & Routes → Add → Custom domain*: dodaj `visenda.eu`, pa `www.visenda.eu`. Aplikacija www sama preusmjerava na glavnu adresu. Webhook u Resendu i adresa za Google prijavu ostaju isti jer se domena ne mijenja.

### 4.4 Svaka sljedeća objava

`pnpm cf:objavi`. Ista naredba šalje i promijenjene vrijednosti iz `.env.local`.

**Objava iz GitHuba (neobavezno).** *Workers & Pages → visenda → Settings → Build → Connect*, repozitorij `brunopernar/Visenda`, grana `main`. Build command ostavi prazno, Deploy command je `pnpm cf:ci`, a pod *Build variables and secrets* dodaj `DATABASE_URL` kao tajnu (za migracije).

### 4.5 Kako je složeno

| Dio | Rješenje |
|---|---|
| Next.js na Workersu | `vinext` (Cloudflareova izvedba Next.js-a, u beti). Lokalni razvoj (`pnpm dev`) i dalje je običan Next.js s ugrađenom bazom. |
| Baza | Supabase preko Hyperdrivea, uvijek šifrirano. Izravna veza s Workersa išla bi nešifrirano. |
| Plakati | Cloudflare Images umjesto `sharp`; besplatno do 5.000 slika mjesečno, nakon toga se sprema izvornik. |
| Mjesto izvođenja | uz bazu (`aws:eu-central-1`, Frankfurt). Ako je Supabase u drugoj regiji, promijeni `placement` u `cloudflare.config.ts`. |
| Zakazani posao | svakih 5 minuta dovrši mailove čija je obrada prekinuta i usput drži besplatnu bazu budnom (umjesto GitHub Actions keepalivea) |
| Testovi | `pnpm test:e2e:cf`: isti testovi u pregledniku, u Cloudflareovu okruženju i s Postgresom |

### 4.6 Ako nešto ne radi

| Poruka | Rješenje |
|---|---|
| „Veza s bazom (Hyperdrive) nije stvorena” | Projekt u Supabaseu je pauziran (*Resume project*) ili je lozinka u `DATABASE_URL` kriva. |
| Error 1102 | Prekoračen procesor na besplatnom planu: uključi Workers Paid (4.2). |
| Domena se ne može dodati jer zapis već postoji | U DNS-u je ostao stari zapis za Netlify (4.3). |
| Resend webhook dobiva 403 | *Security → Bots*: isključi Bot Fight Mode, koji automatske zahtjeve smatra botovima. |
| Greške u radu | *Workers & Pages → visenda → Logs* |

**Povratak na Netlify:** kôd i dalje radi i ondje (`netlify.toml`). Kad se Cloudflare pokaže pouzdanim, `netlify.toml` i `scripts/netlify-ignore.sh` mogu se obrisati.

## 5. Poveži primanje maila

U Resendu: **Webhooks → Add Webhook**

- URL: `https://<tvoja-stranica>/api/inbound/resend`
- događaj: `email.received`

Kopiraj **Signing secret** (počinje s `whsec_`) u `RESEND_WEBHOOK_SECRET` u `.env.local` i ponovno pokreni `pnpm cf:objavi`.

## 6. Prvi test

1. `/admin` → **Testni mail**: provjera obrade bez pravog maila.
2. Sa svoje adrese (`ADMIN_EMAIL`) **proslijedi** jednu okružnicu na `INBOUND_ADDRESS`. Očekivano:
   - sustav prepozna izvornog pošiljatelja (npr. domenu `fsb.unizg.hr`);
   - stigne ti mail „nova zajednica?” s poveznicom; otvori je i klikni **Potvrdi zajednicu**;
   - okružnica se obradi i objavi, a sljedeće s iste domene objavljuju se odmah.
3. Otvori zajednicu, klikni na događaj i isprobaj **Dodaj u moj kalendar** te **Prati u svom kalendaru** na mobitelu i na računalu.

## 7. Računi: prijava putem Googlea

Bez ovog koraka stranica radi, ali gosti ne mogu otvoriti račun (Moj kalendar, praćenje zajednica), a administracija radi samo s lozinkom.

1. Otvori [Google Cloud Console](https://console.cloud.google.com/) i napravi projekt (npr. „Visenda”).
2. **Google Auth Platform** (u starijem izborniku: *APIs & Services → OAuth consent screen*):
   - naziv aplikacije „Visenda”, e-mail za podršku, tip korisnika **External**;
   - dozvole (scopes): samo `openid`, `email`, `profile`. To su osnovne dozvole, pa Google aplikaciju ne mora pregledavati;
   - status objave prebaci na **In production**. Dok je u statusu *Testing*, prijaviti se mogu samo adrese upisane kao testni korisnici.
3. **Clients** (*Credentials → Create credentials → OAuth client ID*), vrsta **Web application**. Pod **Authorized redirect URIs** dodaj:
   - `https://visenda.eu/api/auth/google/callback`
   - `http://localhost:3000/api/auth/google/callback` (za lokalni rad)
4. Kopiraj **Client ID** i **Client secret** u `.env.local` (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`).
5. U `ADMIN_EMAILS` (isto u `.env.local`) upiši svoju Google adresu. Pokreni `pnpm cf:objavi`.

Provjera: na stranici klikni **Prijava**, prijavi se i otvori **Moj račun**. Uz ime mora pisati „Administrator”.

### Tri vrste računa

| Račun | Tko | Što smije |
|---|---|---|
| **Korisnik** | svatko tko se prijavi | Moj kalendar: prati zajednice, sprema događaje, osobna pretplata (ICS) |
| **Organizacija** | Google adresa koju administrator doda kao upravitelja zajednice | uz to: opis zajednice, tko smije objavljivati, odluka o zadržanim mailovima, sakrivanje objava (`/organizacija`) |
| **Administrator** | adrese iz `ADMIN_EMAILS` | sve: potvrda zajednica, upravitelji, stroga ili blaža provjera pošiljatelja, testni mail (`/admin`) |

Upravitelja dodaješ u `/admin` → zajednica → *Upravitelji*. Ovlasti se provjeravaju u bazi pri svakoj radnji, pa uklanjanje upravitelja ili administratora vrijedi odmah. Lozinka (`ADMIN_PASSWORD`) ostaje kao rezervni ulaz u administraciju.

## 8. Plakati i izgled feeda

Ništa se ne postavlja: migracija baze izvršava se sama pri deployu (nove tablice za plakate i mjerenje, teme i formati umjesto starih oznaka).

- **Plakati** se spremaju u bazu, smanjeni na najviše 1000 × 1500 px (WebP, obično 50–200 KB). Besplatnih 500 MB Supabase baze dovoljno je za nekoliko tisuća plakata; kad ih bude više, prebacuju se u Supabase Storage (roadmap).
- **Provjera nakon deploya:** u `/admin` → *Testni mail* pošalji mail s plakatom (polje *Plakat*), pa na naslovnici prebaci na *Objave*. Kartica mora pokazati plakat, datum, vrijeme, mjesto i prijavu.
- **Mjerenje:** `/admin` → *Izgled feeda*. Prvi brojevi pojave se čim netko otvori naslovnicu.

## Brzina

Aplikacija radi uz bazu, pa upit traje nekoliko milisekundi. Zato na Cloudflareu nema predmemorije upita i svaka se objava vidi odmah. Provjera: `pnpm smoke https://visenda.eu`; red „zdravlje” ispisuje trajanje jednog upita (`bazaMs`). Ako je preko 60 ms, regija u `cloudflare.config.ts` (`placement`) ne odgovara regiji Supabase projekta.

## Automatsko prosljeđivanje okružnica

U Gmailu: *Postavke → Prosljeđivanje* (ili filtar za pošiljatelja okružnica) na `INBOUND_ADDRESS`. Gmail prvo šalje potvrdni kôd na tu adresu; naći ćeš ga u Resendu pod **Emails → Receiving**. Kod automatskog prosljeđivanja pošiljatelj ostaje izvorni (npr. fakultet), pa svrstavanje radi i bez prepoznavanja proslijeđene poruke.

## Što treba znati prije javne objave

- **Trajanje obrade.** Mail se obrađuje unutar webhook zahtjeva (AI poziv traje nekoliko sekundi, s PDF privitkom dulje). Ako hosting prekine zahtjev, Resend ponavlja isporuku, a aplikacija tada dovršava prekinutu obradu; poruku možeš i ručno pokrenuti u `/admin` → *Obradi ponovno*. Provjeri ograničenje trajanja funkcija na svom planu.
- **Provjera pošiljatelja.** Automatski se objavljuje samo mail čija je domena dokazana DMARC provjerom (rezultat računa Resend pri primitku, ne može se podmetnuti u poruci). Mail koji izričito padne provjeru odbija se, a mail bez dokaza (domena bez DMARC zapisa) čeka ručnu odluku u `/admin` ili `/organizacija`. Za domenu koja nema DMARC administrator može za tu zajednicu uključiti blažu provjeru (SPF + DKIM), uz manju zaštitu. Zajednica može dopustiti objavu samo s popisa adresa. Prije potvrde nove zajednice provjeri upozorenje „Pošiljatelj nije dokazan”.
- **Povratne poruke objaviteljima.** Nakon obrade pošiljatelj dobiva mail s ishodom i poveznicom na zajednicu (samo dokazanim pošiljateljima, nikad na automatske odgovore, najviše 20 dnevno po adresi). **Bez vlastite domene u Resendu poruke stižu samo na adresu vlasnika Resend računa**, pa organizacije povratnu poruku dobivaju tek nakon što dodaš domenu i postaviš `RESEND_FROM`. Isključivanje: `FEEDBACK_EMAILS=off`.
- **Ograničenja učestalosti.** Najviše 60 mailova dnevno po pošiljatelju, ograničeni pokušaji prijave lozinkom i putem Googlea. Brojači su u bazi, pa vrijede za sve instance poslužitelja.
- **Dnevnik radnji.** Potvrde zajednica, sakrivanja, promjene postavki, upravitelji i prijave bilježe se u tablicu `audit_log`.
- **Dopuštenje za objavu.** Okružnice mogu biti interne. Prije javnog dijeljenja FSB zajednice dogovori s fakultetom što se smije objaviti.
- **Vlastita domena.** Za adresu poput `objavi@tvoja-domena.hr` i slanje obavijesti drugim adresama dodaj domenu u Resendu (MX i DKIM zapisi) te postavi `RESEND_FROM`. Za primanje koristi poddomenu, jer MX zapis preusmjerava svu poštu te domene.
- **Lozinka administratora** je rezervni ulaz u `/admin`: neka bude duga i jedinstvena. Kad Google prijava radi, možeš je isključiti brisanjem `ADMIN_PASSWORD` (tada je administracija dostupna samo računima iz `ADMIN_EMAILS`).

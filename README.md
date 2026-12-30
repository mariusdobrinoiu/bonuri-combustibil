# Bonuri combustibil

Aplicație web instalabilă pe iPhone: scanezi bonurile de combustibil, le grupezi pe luni și trimiți luna ca PDF.

Bonurile rămân doar pe telefon. Aplicația nu le trimite nicăieri.

Instalare: deschide adresa aplicației în Safari, apasă Partajează, apoi „Adaugă pe ecranul principal”.

Data, totalul, litrii, benzinăria și clientul (nume, CUI) se citesc de pe bon direct pe telefon, cu [tesseract.js](https://github.com/naptha/tesseract.js) (Apache 2.0). Regulile de citire sunt în `citire.js` și `client.js`.

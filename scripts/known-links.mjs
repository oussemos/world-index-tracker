// Stocks that kept going under a new ISIN, name and ticker, which identity.mjs cannot detect.
// Reviewed by hand: renamings, new holding companies, changed share lines and shares tendered
// in a takeover. Mergers into another company and spin-offs are left out on purpose.
// To add one: [old ISIN, new ISIN].
export const KNOWN_LINKS = [
  ['US6643971061', 'US30040W1080'], // Northeast Utilities -> Eversource
  ['NZMELE0001S9', 'NZMELE0002S7'], // Meridian Energy, partly paid -> fully paid
  ['IE00BD1NQJ95', 'IE00BY9D5467'], // Actavis -> Allergan
  ['CH0038388911', 'CH0298832814'], // Sulzer, tendered shares
  ['IE00B4XGY116', 'IE00BDB6Q211'], // Willis Group -> Willis Towers Watson
  ['NL0010672325', 'NL0011794037'], // Ahold -> Ahold Delhaize
  ['IE0030606259', 'IE00BD1RP616'], // Bank of Ireland -> Bank of Ireland Group
  ['US0572241075', 'US05722G1004'], // Baker Hughes
  ['US8816091016', 'US03349M1053'], // Tesoro -> Andeavor
  ['US1897541041', 'US8760301072'], // Coach -> Tapestry
  ['US74876Y1010', 'US46266C1053'], // Quintiles IMS -> IQVIA
  ['US7415034039', 'US09857L1089'], // Priceline -> Booking
  ['FR0000124711', 'FR0013326246'], // Unibail-Rodamco -> Unibail-Rodamco-Westfield
  ['DE000A2AADD2', 'DE000A2LQ2L3'], // Innogy, tendered shares
  ['GB0000566504', 'GB00BH0P3Z91'], // BHP Billiton -> BHP Group
  ['AU000000AMC4', 'JE00BJ1F3079'], // Amcor
  ['NL0000009355', 'NL0000388619'], // Unilever NV, certificates -> shares
  ['US8910271043', 'US37959E1029'], // Torchmark -> Globe Life
  ['DE0005501357', 'DE000A2YPGA9'], // Axel Springer, tendered shares
  ['US40414L1098', 'US42250P1030'], // HCP -> Healthpeak
  ['US8715031089', 'US6687711084'], // Symantec -> NortonLifeLock
  ['CA31943B1004', 'CA31890B1031'], // First Capital Realty
  ['US9130171096', 'US75513E1010'], // United Technologies -> Raytheon Technologies
  ['CH0021783391', 'CH0536713180'], // Pargesa, tendered shares
  ['NO0010031479', 'NO0010161896'], // DNB
  ['US5017971046', 'US0708301041'], // L Brands -> Bath & Body Works
  ['CA01626P4033', 'CA01626P3043'], // Couche-Tard, share classes combined
  ['CH0364749348', 'CH1156060167'], // Vifor Pharma, tendered shares
  ['AU000000WPL2', 'AU0000224040'], // Woodside
  ['AU000000TLS2', 'AU0000245342'], // Telstra, temporary line
  ['AU000000ANZ3', 'AU0000261372'], // ANZ, temporary line
  ['NL0000009827', 'CH1216478797'], // DSM -> DSM-Firmenich
  ['US3390411052', 'US2199481068'], // Fleetcor -> Corpay
  ['DE0006062144', 'DE000A40KY26'], // Covestro, tendered shares
  ['CH0012032048', 'CH1499059983'], // Roche, new class of non-voting shares
  ['GB0000536739', 'US8669661048'], // Ashtead -> Sunbelt Rentals
  ['US8816242098', 'IL0006290147'], // Teva, US and Israeli listing
  ['DE000A2E4K43', 'DE000A41YH12'], // Delivery Hero, tendered shares
];

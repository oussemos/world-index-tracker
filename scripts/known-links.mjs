// Stocks that kept going under a new ISIN, name and ticker, which identity.mjs cannot detect,
// or whose old ticker went to another company. renames.mjs suggests new ones.
// Reviewed by hand: renamings, new holding companies, companies that took a new name in a
// merger, changed share lines and shares tendered in a takeover. Companies absorbed by another
// one and spin-offs are left out on purpose.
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
  ['GB00B03MLX29', 'GB00BP6MXD84'], // Royal Dutch Shell -> Shell
  ['AU000000LEI5', 'AU000000CIM7'], // Leighton -> CIMIC
  ['US50076Q1067', 'US5007541064'], // Kraft Foods -> Kraft Heinz
  ['US02917T1043', 'US92339V1008'], // American Realty Capital Properties -> VEREIT
  ['US29266R1086', 'US28035Q1022'], // Energizer Holdings -> Edgewell
  ['US42217K1060', 'US95040Q1040'], // Health Care REIT -> Welltower
  ['AU000000FDC2', 'AU000000VCX7'], // Federation Centres -> Vicinity Centres
  ['US4643301090', 'US4622221004'], // Isis -> Ionis Pharmaceuticals
  ['US5806451093', 'US78409V1044'], // McGraw Hill Financial -> S&P Global
  ['US5312293005', 'US5312296073'], // Liberty Media -> Liberty SiriusXM
  ['JP3955400001', 'JP3305990008'], // Bank of Yokohama -> Concordia
  ['US4517341073', 'BMG475671050'], // IHS -> IHS Markit
  ['US0138175072', 'US03965L1008'], // Alcoa Inc -> Arconic Inc; the ticker went to the new Alcoa
  ['US03965L1008', 'US4432011082'], // Arconic Inc -> Howmet; the ticker went to the new Arconic
  ['GB0033872168', 'GB00BZ02MH16'], // ICAP -> NEX
  ['CA8283361076', 'CA9628791027'], // Silver Wheaton -> Wheaton Precious Metals
  ['CH0015536466', 'CH0364749348'], // Galenica -> Vifor Pharma
  ['IE00BYSZ9G33', 'IE00BF0L3536'], // Allied Irish Banks -> AIB Group
  ['US92210H1059', 'US9815581098'], // Vantiv -> Worldpay Inc, after it bought Worldpay Group
  ['US5272881047', 'US47233W1099'], // Leucadia -> Jefferies
  ['AU0000009771', 'FR0013326246'], // Unibail-Rodamco-Westfield, Australian listing
  ['CA91911K1021', 'CA0717341071'], // Valeant -> Bausch Health
  ['US24703L1035', 'US24703L2025'], // Dell, class V -> class C
  ['VGG607541015', 'VGG1890L1076'], // Michael Kors -> Capri
  ['US26078J1007', 'US26614N1028'], // DowDuPont -> DuPont de Nemours
  ['US0549371070', 'US89832Q1094'], // BB&T -> Truist
  ['US1248572026', 'US92556H2067'], // CBS -> ViacomCBS
  ['CA2925051047', 'US69047Q1022'], // Encana -> Ovintiv
  ['IE00B6330302', 'IE00BK9ZQ967'], // Ingersoll-Rand PLC -> Trane; the ticker went to Gardner Denver
  ['AU000000CTX1', 'AU0000088338'], // Caltex Australia -> Ampol
  ['NL0011031208', 'US92556V1061'], // Mylan -> Viatris
  ['NL0010877643', 'NL00150001Q9'], // Fiat Chrysler -> Stellantis
  ['SG1J27887962', 'SGXE62145532'], // CapitaLand -> CapitaLand Investment
  ['US25470F3029', 'US9344231041'], // Discovery -> Warner Bros. Discovery
  ['US0235861004', 'US0235865062'], // Amerco -> U-Haul, other share class
  ['IE00B1RR8406', 'IE00028FXN24'], // Smurfit Kappa -> Smurfit Westrock
  ['AU000000SVW5', 'AU0000364754'], // Seven Group -> SGH
  ['CA11285B1085', 'CA11284G1081'], // Brookfield Renewable Corp -> Brookfield Renewable Partners Inc
];
